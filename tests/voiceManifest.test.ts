import { afterEach, describe, expect, it, vi } from 'vitest';
import { LINE_IDS, LINE_TEXT, estimateDurationMs } from '../src/core/voice';
import { parseManifest } from '../src/voice/manifest';
import { createWebAudioVoice } from '../src/voice/webAudioVoice';
import linesJson from '../public/voice/lines.json?raw';
import voiceDoc from '../VOICE.md?raw';

describe('voice manifest', () => {
  it('lines.json has every line with its text and mp3 path', () => {
    const manifest = parseManifest(linesJson);
    expect([...manifest.keys()].sort()).toEqual([...LINE_IDS].sort());
    for (const id of LINE_IDS) {
      const e = manifest.get(id)!;
      expect(e.text).toBe(LINE_TEXT[id]);
      expect(e.file).toBe(`voice/${id}.mp3`);
      expect(e.speaker.length).toBeGreaterThan(0);
    }
  });

  it('drops malformed entries', () => {
    const m = parseManifest(
      JSON.stringify([
        { id: 'cop_thinking', speaker: 'cop', text: 'x', file: 'voice/cop_thinking.mp3' },
        { id: 'nope', speaker: 'cop', text: 'x', file: 'f' },
        { id: 'cop_released', speaker: 'cop', text: 'x' },
        null,
      ]),
    );
    expect([...m.keys()]).toEqual(['cop_thinking']);
  });

  it('returns an empty map on invalid JSON or a non-array', () => {
    expect(parseManifest('{oops').size).toBe(0);
    expect(parseManifest('{"a":1}').size).toBe(0);
  });
});

describe('web audio voice', () => {
  const lines = (id: string) => ({ ok: true, status: 200, text: async () => linesJson, arrayBuffer: async () => new ArrayBuffer(1), id });

  function setup(files: Record<string, 'ok' | 'bad-decode' | number> = {}, manifest: 'ok' | 'fail' = 'ok') {
    const subtitles: (string | null)[] = [];
    const sources: { onended: (() => void) | null; stopped: boolean; start: () => void; stop: () => void; connect: () => void; buffer: unknown }[] = [];
    const ctx = {
      state: 'suspended',
      destination: {},
      resume: vi.fn(async () => undefined),
      decodeAudioData: async () => {
        if (current === 'bad-decode') throw new Error('decode');
        return {} as AudioBuffer;
      },
      createBufferSource: () => {
        const s = { onended: null as (() => void) | null, stopped: false, buffer: null, connect() {}, start() {}, stop() { this.stopped = true; this.onended?.(); } };
        sources.push(s);
        return s;
      },
    };
    let current: 'ok' | 'bad-decode' | number = 'ok';
    const fetch = async (url: string) => {
      if (url.endsWith('lines.json')) {
        if (manifest === 'fail') throw new Error('network');
        return lines(url);
      }
      const key = url.replace('/voice/', '').replace('.mp3', '');
      current = files[key] ?? 404;
      return typeof current === 'number'
        ? { ok: false, status: current, text: async () => '', arrayBuffer: async () => new ArrayBuffer(0) }
        : lines(url);
    };
    const voice = createWebAudioVoice(
      { subtitle: (t: string | null) => subtitles.push(t) } as never,
      { fetch, getContext: () => ctx as never, baseUrl: '/' },
    );
    return { voice, subtitles, sources, ctx };
  }

  afterEach(() => vi.useRealTimers());

  it('a missing file shows the subtitle and resolves after the estimate', async () => {
    vi.useFakeTimers();
    const { voice, subtitles } = setup();
    let done = false;
    void voice.play('cop_thinking').then(() => (done = true));
    await vi.advanceTimersByTimeAsync(estimateDurationMs(LINE_TEXT.cop_thinking) - 1);
    expect(subtitles).toEqual([LINE_TEXT.cop_thinking]);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(done).toBe(true);
    expect(subtitles).toEqual([LINE_TEXT.cop_thinking, null]);
  });

  it('a decodable file resolves when the source ends', async () => {
    const { voice, subtitles, sources } = setup({ cop_thinking: 'ok' });
    let done = false;
    const p = voice.play('cop_thinking').then(() => (done = true));
    await vi.waitFor(() => expect(sources).toHaveLength(1));
    expect(done).toBe(false);
    sources[0]!.onended!();
    await p;
    expect(subtitles).toEqual([LINE_TEXT.cop_thinking, null]);
  });

  it('a decode error falls back to the estimate', async () => {
    vi.useFakeTimers();
    const { voice, sources } = setup({ cop_thinking: 'bad-decode' });
    let done = false;
    void voice.play('cop_thinking').then(() => (done = true));
    await vi.advanceTimersByTimeAsync(estimateDurationMs(LINE_TEXT.cop_thinking) + 1);
    expect(done).toBe(true);
    expect(sources).toHaveLength(0);
  });

  it('a newer play replaces the older subtitle', async () => {
    vi.useFakeTimers();
    const { voice, subtitles } = setup();
    const first = voice.play('cop_thinking');
    await vi.advanceTimersByTimeAsync(100);
    const second = voice.play('cop_released');
    await vi.advanceTimersByTimeAsync(10_000);
    await Promise.all([first, second]);
    expect(subtitles).toEqual([LINE_TEXT.cop_thinking, LINE_TEXT.cop_released, null]);
  });

  it('a failed manifest still resolves', async () => {
    vi.useFakeTimers();
    const { voice } = setup({}, 'fail');
    let done = false;
    void voice.play('cop_arrested').then(() => (done = true));
    await vi.advanceTimersByTimeAsync(10_000);
    expect(done).toBe(true);
  });

  it('works without an AudioContext', async () => {
    vi.useFakeTimers();
    const subtitles: (string | null)[] = [];
    const voice = createWebAudioVoice(
      { subtitle: (t: string | null) => subtitles.push(t) } as never,
      { fetch: async () => { throw new Error('x'); }, getContext: () => null, baseUrl: '/' },
    );
    voice.unlock();
    const p = voice.play('cop_thinking');
    await vi.advanceTimersByTimeAsync(10_000);
    await p;
    expect(subtitles).toEqual([LINE_TEXT.cop_thinking, null]);
  });

  it('unlock resumes a suspended context and is safe twice', () => {
    const { voice, ctx } = setup();
    voice.unlock();
    ctx.state = 'running';
    voice.unlock();
    expect(ctx.resume).toHaveBeenCalledTimes(1);
  });
});

describe('VOICE.md', () => {
  it('lists every line id and its file path', () => {
    for (const e of parseManifest(linesJson).values()) {
      expect(voiceDoc).toContain(e.id);
      expect(voiceDoc).toContain(e.file);
    }
  });
});

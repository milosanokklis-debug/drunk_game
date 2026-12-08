import type { Ui } from '../core/context';
import { LINE_TEXT, estimateDurationMs, type LineId, type Voice } from '../core/voice';
import { parseManifest, type Manifest } from './manifest';

export interface VoiceDeps {
  fetch: (url: string) => Promise<Pick<Response, 'ok' | 'status' | 'text' | 'arrayBuffer'>>;
  /** Null when Web Audio is unavailable; lines then show as subtitles only. */
  getContext: () => AudioContext | null;
  baseUrl: string;
}

export interface WebAudioVoice extends Voice {
  unlock(): void;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Plays recordings from public/voice via Web Audio; a line without a usable file shows as a subtitle for its estimated duration. */
export function createWebAudioVoice(ui: Ui, deps: VoiceDeps): WebAudioVoice {
  let latest = 0;
  let current: AudioBufferSourceNode | null = null;
  let manifest: Promise<Manifest> | null = null;
  const buffers = new Map<LineId, Promise<AudioBuffer>>();

  const loadManifest = () =>
    (manifest ??= deps
      .fetch(`${deps.baseUrl}voice/lines.json`)
      .then((r) => (r.ok ? r.text() : ''))
      .then(parseManifest)
      .catch((): Manifest => new Map()));

  const loadBuffer = (id: LineId, ctx: AudioContext): Promise<AudioBuffer> => {
    let buffer = buffers.get(id);
    if (!buffer) {
      buffer = loadManifest().then(async (m) => {
        const entry = m.get(id);
        if (!entry) throw new Error(`no manifest entry for ${id}`);
        const res = await deps.fetch(`${deps.baseUrl}${entry.file}`);
        if (!res.ok) throw new Error(`${entry.file}: HTTP ${res.status}`);
        return ctx.decodeAudioData(await res.arrayBuffer());
      });
      buffers.set(id, buffer);
      buffer.catch(() => buffers.delete(id));
    }
    return buffer;
  };

  const playBuffer = (buffer: AudioBuffer, ctx: AudioContext) =>
    new Promise<void>((resolve) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => resolve();
      current = source;
      source.start();
    });

  return {
    unlock() {
      const ctx = deps.getContext();
      if (ctx?.state === 'suspended') void ctx.resume().catch(() => undefined);
    },
    async play(lineId) {
      const text = LINE_TEXT[lineId];
      const playing = ++latest;
      const previous = current;
      current = null;
      previous?.stop();
      ui.subtitle(text);
      const ctx = deps.getContext();
      const audio = ctx
        ? loadBuffer(lineId, ctx).then(
            (buffer) => (playing === latest ? playBuffer(buffer, ctx) : undefined),
          )
        : Promise.reject(new Error('no AudioContext'));
      await audio.catch(() => wait(estimateDurationMs(text)));
      if (playing === latest) ui.subtitle(null);
    },
  };
}

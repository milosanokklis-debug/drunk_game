import { Group, type Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { GameContext } from '../src/core/context';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { readingPhase } from '../src/phases/reading';
import { WORDS } from '../src/phases/readingLogic';
import { lookAwayActive, stopLookAway } from '../src/services/lookAway';
import { Button } from '../src/ui/button';
import { Panel } from '../src/ui/panel';

beforeAll(() => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => g }) });
});

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

function setup(bac = 0.08) {
  const goTo = vi.fn<(phase: Phase) => void>();
  const play = vi.fn((_id: string) => Promise.resolve());
  let root: Object3D | null = null;
  const ctx = {
    worldRoot: new Group(),
    rig: new Group(),
    run: createRunState(bac, false),
    voice: { play },
    ui: { show: (r: Object3D) => (root = r), message() {}, subtitle() {}, clear() {} },
    goTo,
  } as unknown as GameContext;
  return { ctx, goTo, play, root: () => root };
}

describe('reading phase', () => {
  it('plays the instruction, then shows a clipboard of words with a Done button', async () => {
    stopLookAway();
    const lines = vi.spyOn(Panel.prototype, 'setLines');
    const { ctx, play, root } = setup(0);
    readingPhase.enter(ctx);
    expect(play).toHaveBeenCalledWith('cop_reading_instr');
    expect(lookAwayActive()).toBe(true);
    await flush();
    const words = lines.mock.calls.at(-1)![0].slice(1).join(' ').split(' ');
    expect(words).toHaveLength(40);
    expect(words.every((w) => WORDS.includes(w))).toBe(true);
    const buttons: Button[] = [];
    root()!.traverse((o) => o instanceof Button && buttons.push(o));
    expect(buttons).toHaveLength(1);
    lines.mockRestore();
    readingPhase.exit(ctx);
  });

  it('stores 50 when Done is pressed at 25 s and goes to the verdict', async () => {
    const { ctx, goTo, play, root } = setup();
    readingPhase.enter(ctx);
    await flush();
    for (let i = 0; i < 250; i++) readingPhase.update(0.1, ctx);
    const buttons: Button[] = [];
    root()!.traverse((o) => o instanceof Button && buttons.push(o));
    buttons[0]!.press();
    buttons[0]!.press();
    expect(ctx.run.scores['test-reading']?.value).toBe(50);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('verdict');
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('garbles the words and sways the clipboard at high BAC, not at 0', async () => {
    const lines = vi.spyOn(Panel.prototype, 'setLines');
    const first = (bac: number) => {
      const s = setup(bac);
      readingPhase.enter(s.ctx);
      return s;
    };
    const drunk = first(0.2);
    await flush();
    const shown = lines.mock.calls.at(-1)![0].slice(1).join(' ').split(' ');
    expect(shown.some((w) => !WORDS.includes(w))).toBe(true);
    const before = drunk.root()!.position.clone();
    readingPhase.update(1, drunk.ctx);
    expect(drunk.root()!.position.equals(before)).toBe(false);
    readingPhase.exit(drunk.ctx);
    const sober = first(0);
    await flush();
    readingPhase.update(1, sober.ctx);
    expect(sober.root()!.position.length()).toBe(0);
    lines.mockRestore();
    readingPhase.exit(sober.ctx);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { CRASH_MESSAGE_MS } from '../src/config/tuning';
import type { GameContext } from '../src/core/context';
import type { Phase } from '../src/core/phases';
import { crashedPhase } from '../src/phases/crashed';

describe('crashed phase', () => {
  it('shows both messages in order, then goes to pullover', () => {
    const shown: string[] = [];
    const goTo = vi.fn<(phase: Phase) => void>();
    const clear = vi.fn();
    const ctx = { ui: { show() {}, message: (text: string) => shown.push(text), subtitle() {}, clear }, goTo } as unknown as GameContext;
    const step = CRASH_MESSAGE_MS / 1000 / 10;

    crashedPhase.enter(ctx);
    expect(shown).toEqual(['You crashed']);
    for (let i = 0; i < 9; i++) crashedPhase.update(step, ctx);
    expect(shown).toEqual(['You crashed']);
    for (let i = 0; i < 2; i++) crashedPhase.update(step, ctx);
    expect(shown).toEqual(['You crashed', "That's the bad ending. Let's continue as if you just got pulled over."]);
    for (let i = 0; i < 8; i++) crashedPhase.update(step, ctx);
    expect(goTo).not.toHaveBeenCalled();
    crashedPhase.update(step * 1.5, ctx);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('pullover');
    expect(shown).toHaveLength(2);

    crashedPhase.exit(ctx);
    expect(clear).toHaveBeenCalled();
  });
});

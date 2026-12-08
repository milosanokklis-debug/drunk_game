import { Group } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { VERDICT_FADE_MS, VERDICT_HOLD_MS } from '../src/config/tuning';
import type { GameContext } from '../src/core/context';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { verdictPhase } from '../src/phases/verdict';
import { lookAwayActive, startLookAway } from '../src/services/lookAway';

const flush = async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
};

function setup(score: number) {
  const goTo = vi.fn<(phase: Phase) => void>();
  const play = vi.fn((_id: string) => Promise.resolve());
  const message = vi.fn();
  const doorSlam = vi.fn();
  const run = createRunState(0.1, false);
  for (const key of ['drive', 'test-one-leg', 'test-finger', 'test-reading'] as const) run.scores[key] = { value: score, detail: '' };
  const ctx = {
    worldRoot: new Group(),
    rig: new Group(),
    run,
    voice: { play },
    ui: { show() {}, message, subtitle() {}, clear() {} },
    doorSlam,
    goTo,
  } as unknown as GameContext;
  return { ctx, goTo, play, message, doorSlam };
}

describe('verdict phase', () => {
  it('stops the look-away watch, thinks, then releases a passing run', async () => {
    const { ctx, goTo, play, message } = setup(90);
    startLookAway(ctx, { x: 0, y: 0, z: 0 });
    verdictPhase.enter(ctx);
    expect(lookAwayActive()).toBe(false);
    expect(play.mock.calls).toEqual([['cop_thinking']]);
    expect(ctx.run.verdict).toBeNull();
    await flush();
    expect(ctx.run.verdict).toBe('released');
    expect(play.mock.calls).toEqual([['cop_thinking'], ['cop_released']]);
    expect(message).toHaveBeenCalledWith("You're good to go");
    expect(goTo).toHaveBeenCalledExactlyOnceWith('results');
  });

  it('keeps going when the voice fails', async () => {
    const { ctx, goTo, play } = setup(90);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    play.mockRejectedValue(new Error('no mp3'));
    verdictPhase.enter(ctx);
    await flush();
    expect(goTo).toHaveBeenCalledExactlyOnceWith('results');
  });

  it('arrests a failing run: reach, fade, back seat only while opaque, slam once, results', async () => {
    const { ctx, goTo, play, doorSlam } = setup(30);
    verdictPhase.enter(ctx);
    await flush();
    expect(ctx.run.verdict).toBe('arrested');
    expect(play.mock.calls).toEqual([['cop_thinking'], ['cop_arrested']]);
    expect(play).not.toHaveBeenCalledWith('cop_released');
    const start = { x: ctx.rig.position.x, z: ctx.rig.position.z };
    expect(ctx.rig.children).toHaveLength(1);

    const f = VERDICT_FADE_MS / 1000;
    verdictPhase.update(f * 0.5, ctx);
    expect({ x: ctx.rig.position.x, z: ctx.rig.position.z }).toEqual(start);
    verdictPhase.update(f * 0.5 + 0.01, ctx);
    expect(ctx.rig.position.x).toBe(400);
    expect(doorSlam).not.toHaveBeenCalled();
    verdictPhase.update(f, ctx);
    expect(doorSlam).toHaveBeenCalledTimes(1);
    expect(goTo).not.toHaveBeenCalled();
    verdictPhase.update(VERDICT_HOLD_MS / 1000 + 0.1, ctx);
    expect(doorSlam).toHaveBeenCalledTimes(1);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('results');
    verdictPhase.exit(ctx);
    expect(ctx.rig.children).toHaveLength(0);
    expect(ctx.rig.position.y).toBe(0);
  });
});

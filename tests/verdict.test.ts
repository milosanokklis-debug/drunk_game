import { Group, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { BREATHALYZER_HOLD_S, VERDICT_FADE_MS, VERDICT_HOLD_MS } from '../src/config/tuning';
import type { GameContext } from '../src/core/context';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { verdictPhase } from '../src/phases/verdict';
import { lookAwayActive, startLookAway } from '../src/services/lookAway';
import { enterStop } from '../src/world/stopWorld';

const flush = async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
};

/** Runs the breathalyzer stage: both messages, then the arrest line. */
async function breathe(ctx: GameContext) {
  verdictPhase.update(BREATHALYZER_HOLD_S + 0.01, ctx);
  verdictPhase.update(BREATHALYZER_HOLD_S + 0.01, ctx);
  await flush();
}

function setup(score: number, targetBac = 0.1) {
  const goTo = vi.fn<(phase: Phase) => void>();
  const play = vi.fn((_id: string) => Promise.resolve());
  const message = vi.fn();
  const doorSlam = vi.fn();
  const run = createRunState(targetBac, false);
  for (const key of ['drive', 'test-one-leg', 'test-finger'] as const) run.scores[key] = { value: score, detail: '' };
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
  it('breathalyzes a perfect run at BAC 0.08, reads 0.08 and arrests it', async () => {
    const { ctx, goTo, play, message } = setup(100, 0.08);
    startLookAway(ctx, { x: 0, y: 0, z: 0 });
    verdictPhase.enter(ctx);
    expect(lookAwayActive()).toBe(false);
    expect(play.mock.calls).toEqual([['cop_thinking']]);
    expect(ctx.run.verdict).toBeNull();
    await flush();
    expect(message).toHaveBeenLastCalledWith('Blow into this');
    const arm = enterStop(ctx).stop.cop.nodes.rightArm;
    expect(arm.getObjectByName('breathalyzer')).toBeDefined();
    expect(play.mock.calls).toEqual([['cop_thinking']]);
    await breathe(ctx);
    expect(message.mock.calls.some(([text]) => String(text).includes('0.08'))).toBe(true);
    expect(ctx.run.verdict).toBe('arrested');
    expect(play.mock.calls).toEqual([['cop_thinking'], ['cop_arrested']]);
    expect(play).not.toHaveBeenCalledWith('cop_released');
    for (let i = 0; i < 100 && !goTo.mock.calls.length; i++) verdictPhase.update(0.1, ctx);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('results');
    verdictPhase.exit(ctx);
    expect(arm.getObjectByName('breathalyzer')).toBeUndefined();
  });

  it('releases a perfect run at BAC 0: reads 0.00, no arrest', async () => {
    const { ctx, goTo, play, message, doorSlam } = setup(100, 0);
    verdictPhase.enter(ctx);
    await flush();
    await breathe(ctx);
    const texts = message.mock.calls.map(([text]) => String(text));
    expect(texts.some((t) => t.includes('0.00') && !t.includes('Over the limit'))).toBe(true);
    expect(texts).not.toContain("You're good to go");
    expect(texts).toContain('Blow into this');
    expect(ctx.run.verdict).toBe('released');
    expect(play.mock.calls).toEqual([['cop_thinking'], ['cop_released']]);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('results');
    expect(doorSlam).not.toHaveBeenCalled();
    verdictPhase.exit(ctx);
  });

  it('reads the target BAC when it is over 0.08', async () => {
    const { ctx, message } = setup(100, 0.25);
    verdictPhase.enter(ctx);
    await flush();
    await breathe(ctx);
    expect(message.mock.calls.some(([text]) => String(text).includes('0.25'))).toBe(true);
    verdictPhase.exit(ctx);
  });

  it('keeps going when the voice fails', async () => {
    const { ctx, goTo, play } = setup(90);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    play.mockRejectedValue(new Error('no mp3'));
    verdictPhase.enter(ctx);
    await flush();
    await breathe(ctx);
    for (let i = 0; i < 100 && !goTo.mock.calls.length; i++) verdictPhase.update(0.1, ctx);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('results');
    verdictPhase.exit(ctx);
  });

  it('arrests a failing run: reach, fade, back seat only while opaque, slam once, results', async () => {
    const { ctx, goTo, play, doorSlam } = setup(30);
    verdictPhase.enter(ctx);
    await flush();
    await breathe(ctx);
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

describe('verdict phase breathalyzer', () => {
  it('is held out toward the player', async () => {
    const { ctx } = setup(100, 0.08);
    verdictPhase.enter(ctx);
    await flush();
    const w = enterStop(ctx);
    const cop = w.stop.cop.group;
    cop.updateMatrixWorld(true);
    const dev = cop.getObjectByName('breathalyzer')!.getWorldPosition(new Vector3());
    const player = new Vector3(w.copFront.x, 0, w.copFront.z);
    const shoulder = w.stop.cop.nodes.rightArm.getWorldPosition(new Vector3());
    expect(Math.hypot(dev.x - player.x, dev.z - player.z)).toBeLessThan(Math.hypot(shoulder.x - player.x, shoulder.z - player.z));
    verdictPhase.exit(ctx);
  });
});

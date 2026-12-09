import { Group, Quaternion, Vector3, type Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { GameContext } from '../src/core/context';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { oneLegPhase } from '../src/phases/oneLeg';
import { enterStop } from '../src/world/stopWorld';
import { lookAwayActive, stopLookAway } from '../src/services/lookAway';

beforeAll(() => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => g }) });
});

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

function setup(facing: 'cop' | 'away' = 'cop') {
  const goTo = vi.fn<(phase: Phase) => void>();
  const clear = vi.fn();
  const message = vi.fn();
  const play = vi.fn((_id: string) => Promise.resolve());
  const ctx = {
    worldRoot: new Group(),
    rig: new Group(),
    run: createRunState(0.08, false),
    voice: { play },
    input: {
      headPose: () => ({ position: new Vector3(0, 1.6, 0), quaternion: new Quaternion() }),
      headForward: () => {
        const { copPos } = enterStop(ctx);
        const toCop = new Vector3(copPos.x, copPos.y - 1.6, copPos.z).normalize();
        return facing === 'cop' ? toCop : toCop.negate();
      },
    },
    ui: { show: (_r: Object3D) => {}, message, subtitle() {}, clear },
    goTo,
  } as unknown as GameContext;
  return { ctx, goTo, play, clear, message };
}

describe('one-leg phase', () => {
  it('plays the instruction and keeps the look-away watch on', () => {
    stopLookAway();
    const { ctx, play } = setup();
    oneLegPhase.enter(ctx);
    expect(play).toHaveBeenCalledWith('cop_one_leg_instr');
    expect(lookAwayActive()).toBe(true);
  });

  it('scores after 30 s, plays the done line and moves to the finger test', async () => {
    const { ctx, goTo, play } = setup();
    oneLegPhase.enter(ctx);
    await flush();
    for (let i = 0; i < 29 * 10; i++) oneLegPhase.update(0.1, ctx);
    expect(ctx.run.scores['test-one-leg']).toBeUndefined();
    for (let i = 0; i < 11; i++) oneLegPhase.update(0.1, ctx);
    expect(ctx.run.scores['test-one-leg']?.value).toBeGreaterThanOrEqual(90);
    expect(play).toHaveBeenCalledWith('cop_one_leg_done');
    await flush();
    expect(goTo).toHaveBeenCalledExactlyOnceWith('test-finger');
    oneLegPhase.exit(ctx);
  });

  it('clears the message once after 5 s and keeps the test running', async () => {
    const { ctx, clear } = setup();
    oneLegPhase.enter(ctx);
    await flush();
    for (let i = 0; i < 49; i++) oneLegPhase.update(0.1, ctx);
    expect(clear).not.toHaveBeenCalled();
    for (let i = 0; i < 20; i++) oneLegPhase.update(0.1, ctx);
    expect(clear).toHaveBeenCalledTimes(1);
    expect(ctx.run.scores['test-one-leg']).toBeUndefined();
    oneLegPhase.exit(ctx);
  });

  const runToEnd = async (facing: 'cop' | 'away') => {
    const { ctx } = setup(facing);
    oneLegPhase.enter(ctx);
    await flush();
    for (let i = 0; i < 301; i++) oneLegPhase.update(0.1, ctx);
    oneLegPhase.exit(ctx);
    return ctx.run.scores['test-one-leg']!;
  };

  it('reports the share of time looking at the cop and scores looking away lower', async () => {
    const at = await runToEnd('cop');
    const away = await runToEnd('away');
    expect(at.detail).toMatch(/looked at cop 100%/);
    expect(away.detail).toMatch(/looked at cop 0%/);
    expect(away.value).toBeLessThan(at.value);
  });

  it('tells the player to look at the cop', () => {
    const { ctx, message } = setup();
    oneLegPhase.enter(ctx);
    expect(message).toHaveBeenCalledWith(expect.stringContaining('look at the cop'));
    oneLegPhase.exit(ctx);
  });
});

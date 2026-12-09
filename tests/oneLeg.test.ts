import { Group, Quaternion, Vector3, type Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { GameContext } from '../src/core/context';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { oneLegPhase } from '../src/phases/oneLeg';
import { lookAwayActive, stopLookAway } from '../src/services/lookAway';

beforeAll(() => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => g }) });
});

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

function setup() {
  const goTo = vi.fn<(phase: Phase) => void>();
  const clear = vi.fn();
  const play = vi.fn((_id: string) => Promise.resolve());
  const ctx = {
    worldRoot: new Group(),
    rig: new Group(),
    run: createRunState(0.08, false),
    voice: { play },
    input: {
      headPose: () => ({ position: new Vector3(0, 1.6, 0), quaternion: new Quaternion() }),
      headForward: () => new Vector3(0, 0, -1),
    },
    ui: { show: (_r: Object3D) => {}, message() {}, subtitle() {}, clear },
    goTo,
  } as unknown as GameContext;
  return { ctx, goTo, play, clear };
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
});

import { Group, Mesh, SphereGeometry, Quaternion, Vector3, type Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { GameContext } from '../src/core/context';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { fingerPhase } from '../src/phases/finger';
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
    ui: { show: (_r: Object3D) => {}, message() {}, subtitle() {}, clear() {} },
    goTo,
  } as unknown as GameContext;
  return { ctx, goTo, play };
}

describe('finger phase', () => {
  it('plays the instruction and shows the ball', () => {
    const { ctx, play } = setup();
    fingerPhase.enter(ctx);
    expect(play).toHaveBeenCalledWith('cop_finger_instr');
    const ball = ctx.rig.getObjectByName('finger-ball') as Mesh;
    expect(ball.geometry).toBeInstanceOf(SphereGeometry);
    expect(ctx.rig.getObjectByName('finger-glove')).toBeUndefined();
    fingerPhase.exit(ctx);
    expect(ctx.rig.getObjectByName('finger-ball')).toBeUndefined();
  });

  it('scores after 30 s, plays the done line, moves to reading and keeps the look-away watch on', async () => {
    stopLookAway();
    const { ctx, goTo, play } = setup();
    fingerPhase.enter(ctx);
    await flush();
    for (let i = 0; i < 29 * 10; i++) fingerPhase.update(0.1, ctx);
    expect(ctx.run.scores['test-finger']).toBeUndefined();
    for (let i = 0; i < 11; i++) fingerPhase.update(0.1, ctx);
    const score = ctx.run.scores['test-finger'];
    expect(score).toBeDefined();
    expect(score!.value).toBeGreaterThanOrEqual(0);
    expect(score!.value).toBeLessThanOrEqual(100);
    expect(play).toHaveBeenCalledWith('cop_finger_done');
    await flush();
    expect(goTo).toHaveBeenCalledExactlyOnceWith('test-reading');
    expect(lookAwayActive()).toBe(true);
  });
});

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
  const message = vi.fn();
  const ctx = {
    worldRoot: new Group(),
    rig: new Group(),
    run: createRunState(0.08, false),
    voice: { play },
    input: {
      headPose: () => ({ position: new Vector3(0, 1.6, 0), quaternion: new Quaternion() }),
      headForward: () => new Vector3(0, 0, -1),
    },
    ui: { show: (_r: Object3D) => {}, message, subtitle() {}, clear() {} },
    goTo,
  } as unknown as GameContext;
  return { ctx, goTo, play, message };
}

describe('finger phase', () => {
  it('plays the instruction and shows the ball without a repeating on-screen message', () => {
    const { ctx, play, message } = setup();
    fingerPhase.enter(ctx);
    expect(message).not.toHaveBeenCalled();
    expect(play).toHaveBeenCalledWith('cop_finger_instr');
    const ball = ctx.worldRoot.getObjectByName('finger-ball') as Mesh;
    expect(ball.geometry).toBeInstanceOf(SphereGeometry);
    expect(ctx.rig.getObjectByName('finger-glove')).toBeUndefined();
    fingerPhase.exit(ctx);
    expect(ctx.worldRoot.getObjectByName('finger-ball')).toBeUndefined();
  });

  it('sways with the world: the BAC rotation of worldRoot moves the ball', () => {
    const { ctx } = setup();
    fingerPhase.enter(ctx);
    const ball = ctx.worldRoot.getObjectByName('finger-ball')!;
    const before = ball.getWorldPosition(new Vector3());
    ctx.worldRoot.rotation.y = 0.3;
    ctx.worldRoot.updateMatrixWorld(true);
    expect(ball.getWorldPosition(new Vector3()).distanceTo(before)).toBeGreaterThan(0.01);
    fingerPhase.exit(ctx);
  });

  it('never shows a ui panel while running', async () => {
    const { ctx } = setup();
    const show = vi.spyOn(ctx.ui, 'show');
    fingerPhase.enter(ctx);
    await flush();
    for (let i = 0; i < 20; i++) fingerPhase.update(0.1, ctx);
    expect(show).not.toHaveBeenCalled();
    fingerPhase.exit(ctx);
  });

  it('scores after 30 s, plays the done line, moves to the verdict and keeps the look-away watch on', async () => {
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
    expect(goTo).toHaveBeenCalledExactlyOnceWith('verdict');
    expect(lookAwayActive()).toBe(true);
  });
});

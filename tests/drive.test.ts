import { Group } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { DRIVE_AUTO_STOP_S, DRIVE_COP_S, DRIVE_CRASH_OFF_ROAD_M, DRIVE_MAX_S } from '../src/config/tuning';
import { createPlaceholderBac, intensityFor } from '../src/core/bac';
import type { GameContext } from '../src/core/context';
import type { Input } from '../src/core/input';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { drivePhase } from '../src/phases/drive';
import { distanceToRoad } from '../src/world/road';

const DT = 1 / 60;

function setup(steer: (t: number) => number = () => 0, brake: (t: number) => number = () => 0) {
  let t = 0;
  const input = { steer: () => steer(t), brake: () => brake(t) } as Input;
  const goTo = vi.fn<(phase: Phase) => void>();
  const ctx = {
    worldRoot: new Group(),
    rig: new Group(),
    input,
    bac: createPlaceholderBac(() => 1),
    voice: { play: vi.fn(() => Promise.resolve()) },
    siren: { start: vi.fn(), stop: vi.fn() },
    run: createRunState(0.12, false),
    ui: { show() {}, message: vi.fn(), subtitle() {}, clear: vi.fn() },
    goTo,
  } as unknown as GameContext;
  drivePhase.enter(ctx);
  const runUntil = (end: number) => {
    while (t < end && goTo.mock.calls.length === 0) {
      t += DT;
      drivePhase.update(DT, ctx);
    }
    return t;
  };
  return { ctx, goTo, runUntil };
}

describe('drive phase', () => {
  it('ramps the BAC from 0 and restores the target on exit', () => {
    const { ctx, runUntil } = setup();
    expect(ctx.bac.intensity()).toBe(0);
    runUntil(7.5);
    expect(ctx.bac.intensity()).toBeCloseTo(intensityFor(0.06, 1), 2);
    drivePhase.exit(ctx);
    expect(ctx.bac.intensity()).toBeCloseTo(intensityFor(0.12, 1));
  });

  it('moves the rig down the road', () => {
    const { ctx, runUntil } = setup();
    const start = ctx.rig.position.clone();
    runUntil(2);
    expect(ctx.rig.position.distanceTo(start)).toBeGreaterThan(30);
  });

  it('adds the cop car, siren and cop_pull_over line at 15 s', () => {
    const { ctx, runUntil } = setup();
    runUntil(DRIVE_COP_S - 0.1);
    const before = ctx.worldRoot.children.length;
    expect(ctx.voice.play).not.toHaveBeenCalled();
    runUntil(DRIVE_COP_S + 0.1);
    expect(ctx.worldRoot.children.length).toBe(before + 1);
    expect(ctx.voice.play).toHaveBeenCalledTimes(1);
    expect(ctx.voice.play).toHaveBeenCalledWith('cop_pull_over');
    expect(ctx.siren?.start).toHaveBeenCalledTimes(1);
    runUntil(DRIVE_COP_S + 2);
    expect(ctx.voice.play).toHaveBeenCalledTimes(1);
  });

  it('with no input pulls over from 25 s and goes to pullover by the 30 s cap with a drive score', () => {
    const { ctx, goTo, runUntil } = setup();
    runUntil(DRIVE_AUTO_STOP_S - 0.05);
    expect(goTo).not.toHaveBeenCalled();
    const t = runUntil(DRIVE_MAX_S + 1);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('pullover');
    expect(t).toBeGreaterThan(DRIVE_AUTO_STOP_S);
    expect(t).toBeLessThanOrEqual(DRIVE_MAX_S + DT);
    expect(ctx.run.crashed).toBe(false);
    expect(ctx.run.scores.drive?.value).toBe(100);
  });

  it('goes to pullover before 25 s when braking to a stop after the cop', () => {
    const { ctx, goTo, runUntil } = setup(() => 0, (t) => (t > DRIVE_COP_S ? 1 : 0));
    const t = runUntil(DRIVE_MAX_S + 1);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('pullover');
    expect(t).toBeLessThan(DRIVE_AUTO_STOP_S);
    expect(ctx.run.scores.drive).toBeDefined();
  });

  it('ignores the brake before the cop', () => {
    const { goTo, runUntil } = setup(() => 0, () => 1);
    runUntil(DRIVE_COP_S - 0.1);
    expect(goTo).not.toHaveBeenCalled();
  });

  it('cleans up on exit', () => {
    const { ctx, runUntil } = setup();
    runUntil(DRIVE_COP_S + 1);
    drivePhase.exit(ctx);
    expect(ctx.worldRoot.children).toHaveLength(0);
    expect(ctx.rig.children).toHaveLength(0);
    expect(ctx.rig.position.toArray()).toEqual([0, 0, 0]);
    expect(ctx.rig.rotation.y).toBe(0);
    expect(ctx.siren?.stop).toHaveBeenCalled();
  });
});

describe('drive crash', () => {
  it('steering hard off the road crashes: crashed, score 0, goTo crashed', () => {
    const { ctx, goTo, runUntil } = setup(() => 1);
    const t = runUntil(DRIVE_COP_S);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('crashed');
    expect(t).toBeLessThan(DRIVE_COP_S);
    expect(ctx.run.crashed).toBe(true);
    expect(ctx.run.scores.drive).toEqual({ value: 0, detail: 'Crashed' });
  });
});

describe('drive tree crash', () => {
  it('a tree hit crashes before the car is far off the road', () => {
    const { ctx, goTo, runUntil } = setup((t) => (t < 1.6 ? 1 : 0));
    runUntil(DRIVE_COP_S);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('crashed');
    expect(distanceToRoad(ctx.rig.position.x, ctx.rig.position.z)).toBeLessThan(DRIVE_CRASH_OFF_ROAD_M - 1);
  });
});

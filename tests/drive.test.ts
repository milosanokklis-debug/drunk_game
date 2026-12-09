import { Group } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { DRIVE_AUTO_STOP_S, DRIVE_COP_S, DRIVE_CRASH_OFF_ROAD_M, DRIVE_LANE_M, DRIVE_MAX_S, ROAD_WIDTH_M } from '../src/config/tuning';
import { createPlaceholderBac, intensityFor } from '../src/core/bac';
import type { GameContext } from '../src/core/context';
import type { Input } from '../src/core/input';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { drivePhase } from '../src/phases/drive';
import { distanceToRoad, nearestRoadS, offsetFrom, roadCenterAt } from '../src/world/road';

const DT = 1 / 60;

type Steer = (t: number, rig: Group) => number;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A simple driver aiming at the lane 20 m ahead; it gets through up to about BAC 0.12. Positive steer turns right (heading falls). */
const followRoad: Steer = (_t, rig) => {
  const { x, z } = rig.position;
  const aim = offsetFrom(roadCenterAt(nearestRoadS(x, z) + 20), DRIVE_LANE_M);
  const want = Math.atan2(-(aim.x - x), -(aim.z - z));
  return Math.max(-1, Math.min(1, -2 * wrap(want - rig.rotation.y)));
};

/** Steers toward `lane(t)` 8 m ahead: tight enough to stay in its lane through the U-turns. */
const laneDriver =
  (lane: (t: number) => number): Steer =>
  (t, rig) => {
    const { x, z } = rig.position;
    const aim = offsetFrom(roadCenterAt(nearestRoadS(x, z) + 8), lane(t));
    return Math.max(-1, Math.min(1, -2 * wrap(Math.atan2(-(aim.x - x), -(aim.z - z)) - rig.rotation.y)));
  };

function setup(steer: Steer = followRoad, brake: (t: number) => number = () => 0, targetBac = 0) {
  let t = 0;
  let rig: Group;
  const input = { steer: () => steer(t, rig), brake: () => brake(t) } as Input;
  const goTo = vi.fn<(phase: Phase) => void>();
  const ctx = {
    worldRoot: new Group(),
    rig: (rig = new Group()),
    input,
    bac: createPlaceholderBac(() => 1),
    voice: { play: vi.fn(() => Promise.resolve()) },
    siren: { start: vi.fn(), stop: vi.fn() },
    run: createRunState(targetBac, false),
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
    const { ctx, runUntil } = setup(followRoad, () => 0, 0.12);
    expect(ctx.bac.intensity()).toBe(0);
    runUntil(12.5);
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

  it('adds the cop car, siren and cop_pull_over line at 25 s', () => {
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

  it('following the road it pulls over from 35 s and goes to pullover by the 40 s cap with a drive score', () => {
    const { ctx, goTo, runUntil } = setup();
    runUntil(DRIVE_AUTO_STOP_S - 0.05);
    expect(goTo).not.toHaveBeenCalled();
    const t = runUntil(DRIVE_MAX_S + 1);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('pullover');
    expect(t).toBeGreaterThan(DRIVE_AUTO_STOP_S);
    expect(t).toBeLessThanOrEqual(DRIVE_MAX_S + DT);
    expect(ctx.run.crashed).toBe(false);
    expect(ctx.run.scores.drive?.value).toBeGreaterThanOrEqual(90);
  });

  it('a lane-following drive has 0 centre-line crossings and scores 100', () => {
    const { ctx, runUntil } = setup(laneDriver(() => DRIVE_LANE_M));
    runUntil(DRIVE_MAX_S + 1);
    expect(ctx.run.scores.drive).toEqual({ value: 100, detail: expect.stringContaining('0 centre-line crossings') });
  });

  it('a car steered across the centreline once ends with 1 centre-line crossing', () => {
    const { ctx, runUntil } = setup(laneDriver((t) => (t > 3 && t < 5 ? -DRIVE_LANE_M : DRIVE_LANE_M)));
    runUntil(DRIVE_MAX_S + 1);
    expect(ctx.run.scores.drive).toEqual({ value: 90, detail: expect.stringContaining('1 centre-line crossing,') });
  });

  it('goes to pullover before 35 s when braking to a stop after the cop', () => {
    const { ctx, goTo, runUntil } = setup(followRoad, (t) => (t > DRIVE_COP_S ? 1 : 0));
    const t = runUntil(DRIVE_MAX_S + 1);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('pullover');
    expect(t).toBeLessThan(DRIVE_AUTO_STOP_S);
    expect(ctx.run.scores.drive).toBeDefined();
  });

  it('ignores the brake before the cop', () => {
    const { goTo, runUntil } = setup(followRoad, () => 1);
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

describe('free steering', () => {
  it('with no steering at BAC 0 the car goes straight on at the first bend and leaves the road', () => {
    const { ctx, goTo, runUntil } = setup(() => 0);
    let farthest = 0;
    while (goTo.mock.calls.length === 0 && runUntil(0) < DRIVE_COP_S) {
      runUntil(runUntil(0) + 0.1);
      farthest = Math.max(farthest, distanceToRoad(ctx.rig.position.x, ctx.rig.position.z));
    }
    expect(farthest).toBeGreaterThan(ROAD_WIDTH_M / 2);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('crashed');
    expect(ctx.run.crashed).toBe(true);
  });

  it('with no steering at BAC 0 the heading holds on the first straight', () => {
    const { ctx, runUntil } = setup(() => 0);
    runUntil(4);
    expect(ctx.rig.rotation.y).toBeCloseTo(roadCenterAt(0).heading, 6);
  });

  it('at BAC 0.30 with no steering the car pulls to one side on the first straight', () => {
    const { ctx, runUntil } = setup(() => 0, () => 0, 0.3);
    runUntil(4.5);
    expect(Math.abs(wrap(ctx.rig.rotation.y - roadCenterAt(0).heading))).toBeGreaterThan(0.05);
  });

  it('drunk, the brake after the cop acts late', () => {
    const brakeAt = DRIVE_COP_S + 1;
    const travelled = (targetBac: number) => {
      const { ctx, goTo, runUntil } = setup(followRoad, (t) => (t > brakeAt ? 1 : 0), targetBac);
      runUntil(brakeAt);
      const from = ctx.rig.position.clone();
      runUntil(brakeAt + 0.24);
      expect(goTo).not.toHaveBeenCalled();
      return ctx.rig.position.distanceTo(from);
    };
    expect(travelled(0.12)).toBeGreaterThan(travelled(0) + 0.08);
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
    const { ctx, goTo, runUntil } = setup((t) => (t < 0.15 ? 1 : 0));
    runUntil(DRIVE_COP_S);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('crashed');
    expect(distanceToRoad(ctx.rig.position.x, ctx.rig.position.z)).toBeLessThan(DRIVE_CRASH_OFF_ROAD_M - 1);
  });
});

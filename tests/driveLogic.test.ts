import { describe, expect, it } from 'vitest';
import {
  CRUISE_SPEED_MS,
  DRIVE_BRAKE_DECEL_MS2,
  DRIVE_BRAKE_DELAY_MAX_S,
  DRIVE_BRAKE_THRESHOLD,
  DRIVE_CRASH_OFF_ROAD_M,
  DRIVE_MAX_S,
} from '../src/config/tuning';
import { countCrossing, createCrossings, delayedBrake, driveScore, driveStage, effectiveBac, isFarOffRoad, signedOffset, speedAfterBraking } from '../src/phases/driveLogic';
import { offsetFrom, roadLength } from '../src/world/road';

describe('effectiveBac', () => {
  it('ramps linearly from 0 to the target over 25 s, then holds', () => {
    expect(effectiveBac(0, 0.12)).toBe(0);
    expect(effectiveBac(12.5, 0.12)).toBeCloseTo(0.06);
    expect(effectiveBac(25, 0.12)).toBeCloseTo(0.12);
    expect(effectiveBac(40, 0.12)).toBeCloseTo(0.12);
  });
});

describe('driveStage timeline', () => {
  it('cruises until the cop appears at 25 s', () => {
    expect(driveStage(0, false)).toBe('cruise');
    expect(driveStage(24.9, false)).toBe('cruise');
    expect(driveStage(25, false)).toBe('cop');
  });

  it('starts the auto pull-over at 35 s without braking', () => {
    expect(driveStage(34.9, false)).toBe('cop');
    expect(driveStage(35, false)).toBe('autoStop');
  });

  it('ends earlier when the car is stopped after the cop', () => {
    expect(driveStage(28, true)).toBe('done');
    expect(driveStage(36, true)).toBe('done');
  });

  it('ignores a stop before the cop', () => {
    expect(driveStage(10, true)).toBe('cruise');
  });

  it('ends at the 40 s hard cap', () => {
    expect(driveStage(39.9, false)).toBe('autoStop');
    expect(driveStage(40, false)).toBe('done');
  });

  it('never runs past the end of the road', () => {
    expect(CRUISE_SPEED_MS * DRIVE_MAX_S).toBeLessThanOrEqual(roadLength);
  });
});

describe('driveScore', () => {
  it('is 100 minus 10 per centre-line crossing', () => {
    expect(driveScore(0, false)).toBe(100);
    expect(driveScore(3, false)).toBe(70);
    expect(driveScore(10, false)).toBe(0);
    expect(driveScore(14, false)).toBe(0);
  });

  it('is 0 after a crash', () => {
    expect(driveScore(0, true)).toBe(0);
    expect(driveScore(5, true)).toBe(0);
  });
});

describe('isFarOffRoad', () => {
  it('is true only beyond the crash distance', () => {
    expect(isFarOffRoad(DRIVE_CRASH_OFF_ROAD_M)).toBe(false);
    expect(isFarOffRoad(DRIVE_CRASH_OFF_ROAD_M + 0.01)).toBe(true);
  });
});

describe('speedAfterBraking', () => {
  it('keeps the speed below the brake threshold', () => {
    expect(speedAfterBraking(20, DRIVE_BRAKE_THRESHOLD, 0.5)).toBe(20);
  });

  it('decelerates above the threshold and stops at 0', () => {
    expect(speedAfterBraking(20, 1, 0.5)).toBeCloseTo(20 - DRIVE_BRAKE_DECEL_MS2 * 0.5);
    expect(speedAfterBraking(1, 1, 1)).toBe(0);
  });
});

describe('delayedBrake', () => {
  it('ignores a brake pressed less than the delay ago at intensity 1, then applies it', () => {
    const queue: { t: number; brake: number }[] = [];
    expect(delayedBrake(queue, 0, 1, 1)).toBe(0);
    expect(delayedBrake(queue, DRIVE_BRAKE_DELAY_MAX_S / 2, 1, 1)).toBe(0);
    expect(delayedBrake(queue, DRIVE_BRAKE_DELAY_MAX_S + 0.01, 1, 1)).toBe(1);
  });

  it('applies the brake at once at intensity 0', () => {
    expect(delayedBrake([], 0, 1, 0)).toBe(1);
  });

  it('releases late too, and keeps the queue short', () => {
    const queue: { t: number; brake: number }[] = [];
    let t = 0;
    for (; t < 2; t += 0.1) delayedBrake(queue, t, 1, 1);
    expect(delayedBrake(queue, t, 0, 1)).toBe(1);
    expect(queue.length).toBeLessThan(DRIVE_BRAKE_DELAY_MAX_S / 0.1 + 3);
  });
});

describe('signedOffset', () => {
  it('is positive right of the centreline and negative left, matching offsetFrom', () => {
    const p = { x: 10, z: 20, heading: 0.7 };
    const right = offsetFrom(p, 1.75);
    const left = offsetFrom(p, -2);
    expect(signedOffset(p, right.x, right.z)).toBeCloseTo(1.75);
    expect(signedOffset(p, left.x, left.z)).toBeCloseTo(-2);
  });
});

describe('countCrossing', () => {
  const run = (offsets: number[]) => {
    const state = createCrossings();
    for (const o of offsets) countCrossing(state, o);
    return state.count;
  };

  it('counts one for a right to left pass', () => {
    expect(run([1.7, 0.5, -0.5, -1.7])).toBe(1);
  });

  it('ignores wobble within the hysteresis', () => {
    expect(run([1.7, 0.2, -0.2, 0.1, -0.29, 0.2])).toBe(0);
  });

  it('counts each new left entry after returning right', () => {
    expect(run([1.7, -1, 1, -1])).toBe(2);
  });

  it('counts a jittery pass once', () => {
    expect(run([1, -0.4, -0.2, -0.4, -1])).toBe(1);
  });
});

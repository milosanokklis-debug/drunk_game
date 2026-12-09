import { describe, expect, it } from 'vitest';
import {
  CRUISE_SPEED_MS,
  DRIVE_BRAKE_DECEL_MS2,
  DRIVE_BRAKE_DELAY_MAX_S,
  DRIVE_BRAKE_THRESHOLD,
  DRIVE_CRASH_OFF_ROAD_M,
  DRIVE_MAX_S,
} from '../src/config/tuning';
import { delayedBrake, driveScore, driveStage, effectiveBac, isFarOffRoad, speedAfterBraking } from '../src/phases/driveLogic';
import { roadLength } from '../src/world/road';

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
  it('is 100 minus the share of time off lane', () => {
    expect(driveScore(0, 30, false)).toBe(100);
    expect(driveScore(15, 30, false)).toBe(50);
    expect(driveScore(10, 30, false)).toBe(67);
  });

  it('is 0 after a crash', () => {
    expect(driveScore(0, 30, true)).toBe(0);
    expect(driveScore(12, 20, true)).toBe(0);
  });

  it('is 100 for a drive of no length', () => {
    expect(driveScore(0, 0, false)).toBe(100);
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

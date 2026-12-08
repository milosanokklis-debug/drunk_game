import { describe, expect, it } from 'vitest';
import { FOG_FAR_M, FOG_NEAR_M } from '../src/config/tuning';
import { intensityFor } from '../src/core/bac';
import { fogRange, followAngle, headLag, spinYaw, swayPitch, swayRoll, vignetteOpacity } from '../src/effects/math';

const STEPS = Array.from({ length: 11 }, (_, i) => i / 10);
const T = 2.3;

const linear: Record<string, (i: number) => number> = {
  swayRoll: (i) => swayRoll(T, i),
  swayPitch: (i) => swayPitch(T, i),
  spinYaw: (i) => spinYaw(T, i),
  headLag: (i) => headLag(0.2, 0.5, i),
  vignette: vignetteOpacity,
  fogNearReduction: (i) => FOG_NEAR_M - fogRange(i).near,
  fogFarReduction: (i) => FOG_FAR_M - fogRange(i).far,
};

describe('effect math', () => {
  for (const [name, fn] of Object.entries(linear)) {
    it(`${name}: zero at intensity 0, never decreases, half at 0.5`, () => {
      expect(fn(0)).toBeCloseTo(0);
      const mags = STEPS.map((i) => Math.abs(fn(i)));
      mags.forEach((m, k) => k > 0 && expect(m).toBeGreaterThanOrEqual(mags[k - 1]!));
      expect(Math.abs(fn(0.5))).toBeCloseTo(Math.abs(fn(1)) / 2);
    });
  }

  it('fog is the default at intensity 0 and tighter at 1', () => {
    expect(fogRange(0)).toEqual({ near: FOG_NEAR_M, far: FOG_FAR_M });
    expect(fogRange(1).far).toBeLessThan(FOG_FAR_M);
  });

  it('comfortScale 0.5 at BAC 0.2 equals BAC 0.1 at full', () => {
    expect(swayRoll(T, intensityFor(0.2, 0.5))).toBeCloseTo(swayRoll(T, intensityFor(0.1, 1)));
  });

  it('headLag is capped and followAngle trails the head the short way round', () => {
    expect(Math.abs(headLag(0, 3, 1))).toBeLessThan(1);
    const next = followAngle(3.1, -3.1, 0.016);
    expect(next).toBeGreaterThan(3.1);
  });
});

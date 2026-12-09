import { describe, expect, it } from 'vitest';
import { FOG_FAR_M, FOG_NEAR_M, HEAD_LAG_MAX_RAD, SPIN_YAW_RAD, SWAY_PITCH_RAD, SWAY_ROLL_RAD } from '../src/config/tuning';
import { intensityFor } from '../src/core/bac';
import { blackoutOpacity, blurAmount, createBlackoutState, fogRange, followAngle, headLag, spinRoll, spinYaw, swayPitch, swayRoll, vignetteOpacity } from '../src/effects/math';

const STEPS = Array.from({ length: 11 }, (_, i) => i / 10);
const T = 2.3;

const linear: Record<string, (i: number) => number> = {
  swayRoll: (i) => swayRoll(T, i),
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

  for (const [name, fn] of [['swayPitch', (i: number) => swayPitch(T, i)], ['spinYaw', (i: number) => spinYaw(T, i)]] as const) {
    it(`${name}: zero at intensity 0 and never decreases`, () => {
      expect(fn(0)).toBeCloseTo(0);
      const mags = STEPS.map((i) => Math.abs(fn(i)));
      mags.forEach((m, k) => k > 0 && expect(m).toBeGreaterThanOrEqual(mags[k - 1]!));
    });
  }

  const peak = (fn: (t: number, i: number) => number, bac: number) => {
    let p = 0;
    for (let t = 0; t <= 60; t += 0.01) p = Math.max(p, Math.abs(fn(t, intensityFor(bac, 1))));
    return p;
  };

  for (const [name, fn] of [['swayPitch', swayPitch], ['spinYaw', spinYaw]] as const) {
    it(`${name}: BAC 0.25 peaks at least 2x BAC 0.15, and is continuous at 0.20`, () => {
      expect(peak(fn, 0.25)).toBeGreaterThanOrEqual(2 * peak(fn, 0.15));
      expect(peak(fn, 0.2001)).toBeCloseTo(peak(fn, 0.2), 1);
      expect(Math.abs(peak(fn, 0.2001) / peak(fn, 0.2) - 1)).toBeLessThan(0.02);
    });
  }

  for (const [name, fn, amp] of [['swayPitch', swayPitch, SWAY_PITCH_RAD], ['spinYaw', spinYaw, SPIN_YAW_RAD]] as const) {
    it(`${name}: ramps steeply from BAC 0.15`, () => {
      const linearAt = (bac: number) => intensityFor(bac, 1) * amp;
      expect(peak(fn, 0.15) / linearAt(0.15)).toBeCloseTo(1, 1);
      expect(peak(fn, 0.2)).toBeGreaterThanOrEqual(1.5 * linearAt(0.2));
      expect(peak(fn, 0.3)).toBeGreaterThanOrEqual(2.2 * linearAt(0.3));
    });
  }

  it('blur is strong early: BAC 0.12 at least 0.5 all period; BAC 0.3 within 0.7..1', () => {
    for (let t = 0; t <= 8; t += 0.05) {
      expect(blurAmount(0.12, t, 1)).toBeGreaterThanOrEqual(0.5);
      expect(blurAmount(0.3, t, 1)).toBeGreaterThan(0.7);
      expect(blurAmount(0.3, t, 1)).toBeLessThanOrEqual(1);
    }
  });

  it('fog is the default at intensity 0 and tighter at 1', () => {
    expect(fogRange(0)).toEqual({ near: FOG_NEAR_M, far: FOG_FAR_M });
    expect(fogRange(1).far).toBeLessThan(FOG_FAR_M);
  });

  it('comfortScale 0.5 at BAC 0.2 equals BAC 0.1 at full', () => {
    expect(swayRoll(T, intensityFor(0.2, 0.5))).toBeCloseTo(swayRoll(T, intensityFor(0.1, 1)));
  });

  it('headLag is capped and followAngle trails the head the short way round', () => {
    expect(Math.abs(headLag(0, 3, 1))).toBeCloseTo(HEAD_LAG_MAX_RAD);
    const next = followAngle(3.1, -3.1, 0.016);
    expect(next).toBeGreaterThan(3.1);
  });

  const peakRoll = (intensity: number) => {
    let peak = 0;
    for (let t = 0; t <= 10; t += 0.01) peak = Math.max(peak, Math.abs(swayRoll(t, intensity)));
    return peak;
  };

  it('sways about twice as much: at least 0.13 rad at full, more at BAC 0.20 than the old full 0.07', () => {
    expect(peakRoll(1)).toBeGreaterThanOrEqual(0.13);
    expect(peakRoll(intensityFor(0.2, 1))).toBeGreaterThan(0.07);
  });

  it('head lag trails up to about twice as far as before (0.5 rad)', () => {
    expect(HEAD_LAG_MAX_RAD).toBeGreaterThanOrEqual(0.9);
  });
});

/** Small seeded generator so the blackout schedule is repeatable. */
function seeded(seed: number): () => number {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

/** Runs the blackout schedule for `seconds` at 60 fps; returns each blackout's length (time opacity > 0) and the max opacity. */
function blackouts(bac: number, comfort: number, seconds = 60) {
  const state = createBlackoutState();
  const random = seeded(7);
  const dt = 1 / 60;
  const lengths: number[] = [];
  let current = 0;
  let max = 0;
  for (let t = 0; t < seconds; t += dt) {
    const opacity = blackoutOpacity(state, dt, bac, comfort, random);
    max = Math.max(max, opacity);
    if (opacity > 0) current += dt;
    else if (current > 0) {
      lengths.push(current);
      current = 0;
    }
  }
  return { lengths, max };
}

describe('blackouts', () => {
  it('never black out at BAC 0.12', () => {
    expect(blackouts(0.12, 1).max).toBe(0);
  });

  it('at BAC 0.30 black out fully at least 4 times a minute, each 1-2 s', () => {
    const { lengths, max } = blackouts(0.3, 1);
    expect(max).toBe(1);
    expect(lengths.length).toBeGreaterThanOrEqual(4);
    for (const length of lengths) {
      expect(length).toBeGreaterThanOrEqual(1);
      expect(length).toBeLessThanOrEqual(2);
    }
  });

  it('come less often at BAC 0.16 than at 0.30, between 8 and 15 s apart', () => {
    const low = blackouts(0.16, 1, 120).lengths.length;
    expect(low).toBeGreaterThanOrEqual(120 / 15 - 1);
    expect(low).toBeLessThan(blackouts(0.3, 1, 120).lengths.length);
  });

  it('are shorter with reduced effects', () => {
    const full = blackouts(0.3, 1).lengths;
    const reduced = blackouts(0.3, 0.5).lengths;
    expect(reduced.length).toBeGreaterThan(0);
    expect(Math.max(...reduced)).toBeLessThan(Math.min(...full));
  });
});

describe('blurAmount', () => {
  it('is 0 below the legal limit and grows with BAC', () => {
    expect(blurAmount(0.04, 3, 1)).toBe(0);
    expect(blurAmount(0.1, 3, 1)).toBeGreaterThan(0);
    for (const t of [1, 2.5, 4.5]) expect(blurAmount(0.3, t, 1)).toBeGreaterThan(blurAmount(0.15, t, 1));
    expect(blurAmount(0.3, 3, 1)).toBeLessThanOrEqual(1);
  });

  it('pulses in and out', () => {
    const values = Array.from({ length: 100 }, (_, k) => blurAmount(0.3, k * 0.1, 1));
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.1);
  });

  it('is lighter with reduced effects', () => {
    expect(blurAmount(0.3, 3, 0.5)).toBeCloseTo(blurAmount(0.3, 3, 1) / 2);
  });
});

describe('blurAmount pulse', () => {
  it('peaks at 1 and never fully clears', () => {
    const values = Array.from({ length: 80 }, (_, k) => blurAmount(0.3, k * 0.1, 1));
    expect(Math.max(...values)).toBeCloseTo(1);
    expect(Math.min(...values)).toBeGreaterThan(0);
  });

  it('at BAC 0.16 stays blurry across the period and still pulses', () => {
    const values = Array.from({ length: 32 }, (_, k) => blurAmount(0.16, k * 0.25, 1));
    expect(Math.min(...values)).toBeGreaterThan(0);
    expect(Math.max(...values)).toBeGreaterThan(1.1 * Math.min(...values));
  });
});

describe('spinRoll', () => {
  const peak = (i: number) => {
    let p = 0;
    for (let t = 0; t <= 30; t += 0.01) p = Math.max(p, Math.abs(spinRoll(t, i)));
    return p;
  };

  it('is zero when sober and grows with BAC beyond the sway roll', () => {
    expect(spinRoll(T, 0)).toBe(0);
    expect(peak(intensityFor(0.3, 1))).toBeGreaterThan(peak(intensityFor(0.1, 1)));
    expect(peak(intensityFor(0.3, 1))).toBeGreaterThan(SWAY_ROLL_RAD);
  });

  it('shrinks with the comfort scale', () => {
    expect(peak(intensityFor(0.3, 0.5))).toBeLessThan(peak(intensityFor(0.3, 1)));
  });
});

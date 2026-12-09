import { describe, expect, it } from 'vitest';
import { createSteerState, steerResponse } from '../src/effects/steering';

const run = (raw: number, seconds: number, intensity: number, state = createSteerState()) => {
  let out = 0;
  for (let t = 0; t < seconds; t += 0.016) out = steerResponse(raw, state, 0.016, intensity);
  return { out, state };
};

describe('steerResponse', () => {
  it('returns the raw input at intensity 0', () => {
    expect(steerResponse(0.7, createSteerState(), 0.016, 0)).toBe(0.7);
  });

  it('lags a full-right input at intensity 1', () => {
    expect(run(1, 0.016, 1).out).toBeLessThan(1);
  });

  it('lag grows with intensity', () => {
    const outs = [0, 0.25, 0.5, 0.75, 1].map((i) => run(1, 0.1, i).out);
    outs.forEach((o, k) => k > 0 && expect(o).toBeLessThan(outs[k - 1]!));
  });

  it('overshoots past zero when the input is released', () => {
    const { state } = run(1, 3, 1);
    let min = 1;
    for (let t = 0; t < 2; t += 0.016) min = Math.min(min, steerResponse(0, state, 0.016, 1));
    expect(min).toBeLessThan(-0.05);
  });

  it('stays within -1..1', () => {
    const state = createSteerState();
    for (let t = 0; t < 4; t += 0.1) {
      const out = steerResponse(t % 0.4 < 0.2 ? 1 : -1, state, 0.1, 1);
      expect(Math.abs(out)).toBeLessThanOrEqual(1);
    }
  });

  /** Old constants (tau 0.35 s, gain 0.7): a step to 0.5 reached 90% at 0.66 s and peaked at 0.686. */
  const OLD_T90_S = 0.66;
  const OLD_PEAK = 0.686;

  it('at intensity 1 a step input reaches 90% later and overshoots more than before', () => {
    const state = createSteerState();
    let t90 = -1;
    let peak = 0;
    for (let t = 0; t < 5; t += 0.01) {
      const out = steerResponse(0.5, state, 0.01, 1);
      if (t90 < 0 && out >= 0.45) t90 = t;
      peak = Math.max(peak, out);
    }
    expect(t90).toBeGreaterThan(OLD_T90_S + 0.2);
    expect(peak).toBeGreaterThan(OLD_PEAK + 0.05);
  });
});

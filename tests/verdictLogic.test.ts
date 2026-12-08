import { describe, expect, it } from 'vitest';
import type { RunState } from '../src/core/run';
import { createRunState } from '../src/core/run';
import { verdictFor, weightedTotal } from '../src/phases/verdictLogic';

function run(scores: [number, number, number, number], lookAways = 0): RunState {
  const r = createRunState(0.1, false);
  const [d, o, f, t] = scores;
  r.scores = {
    drive: { value: d, detail: '' },
    'test-one-leg': { value: o, detail: '' },
    'test-finger': { value: f, detail: '' },
    'test-reading': { value: t, detail: '' },
  };
  r.lookAways = lookAways;
  return r;
}

describe('verdict math', () => {
  it('all 100s is 100 and released', () => {
    expect(weightedTotal(run([100, 100, 100, 100]))).toBe(100);
    expect(verdictFor(run([100, 100, 100, 100]))).toBe('released');
  });

  it('weights 20/35/35/10', () => {
    expect(weightedTotal(run([100, 50, 0, 20]))).toBeCloseTo(20 + 17.5 + 0 + 2);
  });

  it('missing scores count 0', () => {
    const r = createRunState(0.1, false);
    r.scores = { drive: { value: 100, detail: '' } };
    expect(weightedTotal(r)).toBeCloseTo(20);
  });

  it('look-aways cost 2 each, capped at 10', () => {
    expect(weightedTotal(run([100, 100, 100, 100], 3))).toBe(94);
    expect(weightedTotal(run([100, 100, 100, 100], 7))).toBe(90);
  });

  it('clamps to 0..100', () => {
    expect(weightedTotal(run([0, 0, 0, 0], 7))).toBe(0);
  });

  it('59.9 is arrested, 60 is released', () => {
    expect(verdictFor(run([59.9, 59.9, 59.9, 59.9]))).toBe('arrested');
    expect(verdictFor(run([60, 60, 60, 60]))).toBe('released');
  });
});

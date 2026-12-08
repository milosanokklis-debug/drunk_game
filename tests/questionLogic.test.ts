import { describe, expect, it } from 'vitest';
import { buttonDifficulty } from '../src/phases/questionLogic';
import { createRunState } from '../src/core/run';

const mag = (v: { x: number; y: number }) => Math.hypot(v.x, v.y);
const peak = (bac: number, pick: 'drift' | 'jitter') => {
  let best = 0;
  for (let t = 0; t < 10; t += 0.01) best = Math.max(best, mag(buttonDifficulty(bac, 2, t)[pick]));
  return best;
};

describe('buttonDifficulty', () => {
  it('is plain at BAC 0', () => {
    const d = buttonDifficulty(0, 3, 4.2);
    expect(d.scale).toBe(1);
    expect(mag(d.drift)).toBe(0);
    expect(mag(d.jitter)).toBe(0);
  });
  it('shrinks, drifts and jitters more as BAC rises', () => {
    expect(buttonDifficulty(0.16, 0, 1).scale).toBeLessThan(buttonDifficulty(0.08, 0, 1).scale);
    expect(buttonDifficulty(0.08, 0, 1).scale).toBeLessThan(1);
    expect(peak(0.16, 'drift')).toBeGreaterThan(peak(0.08, 'drift'));
    expect(peak(0.16, 'jitter')).toBeGreaterThan(peak(0.08, 'jitter'));
  });
  it('is deterministic and differs per button', () => {
    expect(buttonDifficulty(0.12, 1, 3.3)).toEqual(buttonDifficulty(0.12, 1, 3.3));
    expect(buttonDifficulty(0.12, 1, 3.3).drift).not.toEqual(buttonDifficulty(0.12, 2, 3.3).drift);
  });
});

describe('RunState.answer', () => {
  it('holds text and press time', () => {
    const run = createRunState(0.1, false);
    run.answer = { text: 'No', msToPress: 1200 };
    expect(run.answer.msToPress).toBe(1200);
  });
});

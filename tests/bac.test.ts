import { describe, expect, it } from 'vitest';
import { createPlaceholderBac, intensityFor } from '../src/core/bac';

describe('intensityFor (step 4)', () => {
  it('scales BAC to 0..1 against the max BAC and the comfort scale', () => {
    expect(intensityFor(0, 1)).toBe(0);
    expect(intensityFor(0.1, 1)).toBeCloseTo(0.5);
    expect(intensityFor(0.3, 1)).toBe(1);
    expect(intensityFor(0.2, 0.5)).toBeCloseTo(0.5);
  });
});

describe('placeholder BacEffects (step 4)', () => {
  it('stores the level and reports intensity with the current comfort scale', () => {
    let comfort = 1;
    const bac = createPlaceholderBac(() => comfort);
    expect(bac.intensity()).toBe(0);
    bac.setLevel(0.1);
    expect(bac.intensity()).toBeCloseTo(0.5);
    comfort = 0.5;
    expect(bac.intensity()).toBeCloseTo(0.25);
  });
});

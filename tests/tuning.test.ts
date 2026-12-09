import { describe, expect, it } from 'vitest';
import { BAC_OPTIONS, COMFORT_SCALE_REDUCED } from '../src/config/tuning';

describe('tuning (step 1)', () => {
  it('offers the eight menu BAC levels up to 0.30', () => {
    expect(BAC_OPTIONS).toEqual([0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3]);
  });

  it('halves effects in reduced mode', () => {
    expect(COMFORT_SCALE_REDUCED).toBe(0.5);
  });
});

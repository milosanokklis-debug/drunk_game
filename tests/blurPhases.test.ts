import { describe, expect, it } from 'vitest';
import { effectsEnabledFor } from '../src/effects/math';

describe('effectsEnabledFor', () => {
  it('is off in the menu, crashed, results and the verdict cutscene', () => {
    for (const phase of ['menu', 'crashed', 'results'] as const) expect(effectsEnabledFor(phase, false)).toBe(false);
    expect(effectsEnabledFor('verdict', true)).toBe(false);
  });

  it('is on while driving and being tested', () => {
    for (const phase of ['drive', 'pullover', 'question', 'test-finger', 'verdict'] as const) expect(effectsEnabledFor(phase, false)).toBe(true);
  });
});

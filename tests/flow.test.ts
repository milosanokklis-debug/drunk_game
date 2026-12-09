import { describe, expect, it } from 'vitest';
import { PHASES } from '../src/core/phases';
import { PLACEHOLDER_PHASES, nextPhase } from '../src/phases/placeholder';

describe('placeholder flow (step 5)', () => {
  it('has no placeholder phases left', () => {
    expect(PLACEHOLDER_PHASES).toEqual([]);
  });

  it('orders the phases', () => {
    expect(nextPhase('crashed')).toBe('pullover');
    expect(nextPhase('drive')).toBe('pullover');
    expect(nextPhase('test-finger')).toBe('verdict');
    expect(PHASES as readonly string[]).not.toContain('test-reading');
    expect(nextPhase('verdict')).toBe('results');
    expect(PLACEHOLDER_PHASES).not.toContain('menu');
    expect(PLACEHOLDER_PHASES).not.toContain('results');
    expect(PLACEHOLDER_PHASES).not.toContain('drive');
    expect(PLACEHOLDER_PHASES).not.toContain('crashed');
    expect(PLACEHOLDER_PHASES).not.toContain('pullover');
    expect(PLACEHOLDER_PHASES).not.toContain('question');
    expect(PLACEHOLDER_PHASES).not.toContain('test-one-leg');
    expect(PLACEHOLDER_PHASES).not.toContain('test-finger');
    expect(PLACEHOLDER_PHASES).not.toContain('verdict');
  });
});

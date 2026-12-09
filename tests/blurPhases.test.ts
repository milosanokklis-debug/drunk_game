import { describe, expect, it } from 'vitest';
import { blurEnabledFor } from '../src/effects/math';

describe('blurEnabledFor', () => {
  it('blurs every phase but the menu', () => {
    for (const phase of ['drive', 'question', 'test-finger', 'verdict'] as const) expect(blurEnabledFor(phase)).toBe(true);
    expect(blurEnabledFor('menu')).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { parseDeepLink } from '../src/core/deeplink';

describe('parseDeepLink (step 3)', () => {
  it('reads phase and bac', () => {
    expect(parseDeepLink('?phase=question&bac=0.16')).toEqual({ phase: 'question', bac: 0.16, desktop: false });
  });

  it('reaches each sobriety test in desktop mode', () => {
    for (const phase of ['test-one-leg', 'test-finger', 'test-reading'] as const) {
      expect(parseDeepLink(`?desktop&phase=${phase}`)).toEqual({ phase, desktop: true });
    }
  });

  it('clamps bac into the deep-link range', () => {
    expect(parseDeepLink('?bac=0.9').bac).toBe(0.3);
    expect(parseDeepLink('?desktop&bac=0.3').bac).toBe(0.3);
    expect(parseDeepLink('?bac=-1').bac).toBe(0);
  });

  it('ignores a non-numeric bac and an unknown phase', () => {
    expect(parseDeepLink('?bac=abc')).toEqual({ desktop: false });
    expect(parseDeepLink('?bac=')).toEqual({ desktop: false });
    expect(parseDeepLink('?phase=bogus')).toEqual({ desktop: false });
  });

  it('sets desktop when the flag is present', () => {
    expect(parseDeepLink('?desktop')).toEqual({ desktop: true });
    expect(parseDeepLink('?desktop&phase=results&bac=0.16')).toEqual({ phase: 'results', bac: 0.16, desktop: true });
  });

  it('sets playground for phase=effects without a phase', () => {
    expect(parseDeepLink('?desktop&phase=effects&bac=0.12')).toEqual({ playground: 'effects', bac: 0.12, desktop: true });
  });

  it('sets playground for phase=gallery', () => {
    expect(parseDeepLink('?desktop&phase=gallery')).toEqual({ playground: 'gallery', desktop: true });
  });

  it('returns only desktop false for an empty query', () => {
    expect(parseDeepLink('')).toEqual({ desktop: false });
  });
});

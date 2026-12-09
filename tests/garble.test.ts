import { describe, expect, it } from 'vitest';
import { garble } from '../src/core/garble';

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const changed = (a: string, b: string) => [...a].filter((c, i) => c !== b[i]).length;
const TEXT = 'Of course not';
const LETTERS = 11;

describe('garble', () => {
  it('leaves the text alone at BAC 0', () => {
    expect(garble(TEXT, 0, seeded(1))).toBe(TEXT);
  });

  it('changes letters at BAC 0.2 within the cap, keeping words and spaces', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const out = garble(TEXT, 0.2, seeded(seed));
      expect(out).not.toBe(TEXT);
      expect(out.split(' ')).toHaveLength(3);
      expect(changed(TEXT, out) / LETTERS).toBeLessThanOrEqual(0.4);
    }
  });

  it('changes fewer letters at 0.1 than at 0.2', () => {
    const total = (bac: number) => Array.from({ length: 20 }, (_, s) => changed(TEXT, garble(TEXT, bac, seeded(s + 1)))).reduce((a, b) => a + b);
    expect(total(0.1)).toBeLessThan(total(0.2));
  });

  it('is deterministic for a seed', () => {
    expect(garble(TEXT, 0.2, seeded(7))).toBe(garble(TEXT, 0.2, seeded(7)));
  });
});

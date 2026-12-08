import { describe, expect, it } from 'vitest';
import { randomWords, readingScore, WORDS } from '../src/phases/readingLogic';

describe('readingScore', () => {
  it('is 100 at 10 s, 50 at 25 s and 0 at 40 s', () => {
    expect(readingScore(10).value).toBe(100);
    expect(readingScore(25).value).toBe(50);
    expect(readingScore(40).value).toBe(0);
  });

  it('clamps outside 10-40 s', () => {
    expect(readingScore(3).value).toBe(100);
    expect(readingScore(90).value).toBe(0);
  });

  it('says the time in the detail', () => {
    expect(readingScore(25).detail).toMatch(/25\.0 s/);
  });
});

describe('randomWords', () => {
  it('picks the asked number of words from the list with the given random source', () => {
    const words = randomWords(40, () => 0);
    expect(words).toHaveLength(40);
    expect(new Set(words)).toEqual(new Set([WORDS[0]]));
    expect(randomWords(3, () => 0.9999)).toEqual(Array(3).fill(WORDS[WORDS.length - 1]));
  });

  it('defaults to Math.random', () => {
    expect(randomWords(40).every((w) => WORDS.includes(w))).toBe(true);
  });
});

import { QUESTION_MAX_BAC, READING_FULL_S, READING_SWAY_HZ, READING_SWAY_M, READING_ZERO_S } from '../config/tuning';
import type { Score } from '../core/run';

export const WORDS: readonly string[] = [
  'apple', 'river', 'candle', 'window', 'garden', 'pencil', 'rocket', 'button', 'yellow', 'forest',
  'bridge', 'castle', 'dinner', 'engine', 'feather', 'guitar', 'hammer', 'island', 'jacket', 'kitten',
  'ladder', 'mirror', 'needle', 'orange', 'pillow', 'quarter', 'rabbit', 'saddle', 'ticket', 'umbrella',
  'velvet', 'wallet', 'zipper', 'anchor', 'basket', 'cactus', 'dragon', 'falcon', 'goblet', 'helmet',
  'jungle', 'lemon', 'marble', 'napkin', 'oyster', 'parrot', 'ribbon', 'silver', 'tunnel', 'walnut',
];

/** `count` words drawn from WORDS with `random` (0 <= r < 1). */
export function randomWords(count: number, random: () => number = Math.random): string[] {
  return Array.from({ length: count }, () => WORDS[Math.floor(random() * WORDS.length)]!);
}

/** Score for pressing Done after `seconds`. */
export function readingScore(seconds: number): Score {
  const k = (READING_ZERO_S - seconds) / (READING_ZERO_S - READING_FULL_S);
  return { value: Math.round(100 * Math.min(1, Math.max(0, k))), detail: `read in ${seconds.toFixed(1)} s` };
}

/** Clipboard offset `t` seconds after it appeared; the sway grows linearly with BAC. */
export function readingSway(bac: number, t: number): { x: number; y: number } {
  const k = Math.min(1, Math.max(0, bac / QUESTION_MAX_BAC));
  const a = 2 * Math.PI * READING_SWAY_HZ * t;
  return { x: k * READING_SWAY_M * Math.sin(a), y: k * READING_SWAY_M * Math.cos(a * 0.7) };
}

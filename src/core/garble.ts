import { GARBLE_MAX_RATIO, QUESTION_MAX_BAC } from '../config/tuning';

/** Replaces letters of `text` with other letters; the share grows linearly with `bac`, at most GARBLE_MAX_RATIO. */
export function garble(text: string, bac: number, random: () => number = Math.random): string {
  const k = Math.min(1, Math.max(0, bac / QUESTION_MAX_BAC));
  if (k === 0) return text;
  const chars = [...text];
  const letters = chars.flatMap((c, i) => (/[a-z]/i.test(c) ? [i] : []));
  const count = Math.min(letters.length, Math.max(1, Math.floor(letters.length * GARBLE_MAX_RATIO * k)));
  for (let n = 0; n < count; n++) {
    const pick = n + Math.floor(random() * (letters.length - n));
    [letters[n], letters[pick]] = [letters[pick]!, letters[n]!];
    const i = letters[n]!;
    const original = chars[i]!;
    const lower = original.toLowerCase();
    let code = 97 + Math.floor(random() * 25);
    if (String.fromCharCode(code) >= lower) code++;
    const next = String.fromCharCode(code);
    chars[i] = original === lower ? next : next.toUpperCase();
  }
  return chars.join('');
}

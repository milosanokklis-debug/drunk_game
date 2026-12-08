import {
  QUESTION_DRIFT_HZ,
  QUESTION_DRIFT_M,
  QUESTION_JITTER_HZ,
  QUESTION_JITTER_M,
  QUESTION_MAX_BAC,
  QUESTION_SHRINK_MAX,
} from '../config/tuning';

export interface Offset {
  x: number;
  y: number;
}

export interface ButtonDifficulty {
  scale: number;
  drift: Offset;
  jitter: Offset;
}

/** How button `index` is scaled and moved `t` seconds after it appeared; everything grows linearly with BAC. */
export function buttonDifficulty(bac: number, index: number, t: number): ButtonDifficulty {
  const k = Math.min(1, Math.max(0, bac / QUESTION_MAX_BAC));
  const drift = 2 * Math.PI * QUESTION_DRIFT_HZ * t;
  const jitter = 2 * Math.PI * QUESTION_JITTER_HZ * t;
  const phase = index * 1.7;
  return {
    scale: 1 - k * QUESTION_SHRINK_MAX,
    drift: { x: k * QUESTION_DRIFT_M * Math.sin(drift + phase), y: k * QUESTION_DRIFT_M * Math.cos(drift * 0.7 + phase * 1.3) },
    jitter: { x: k * QUESTION_JITTER_M * Math.sin(jitter + phase * 2.1), y: k * QUESTION_JITTER_M * Math.sin(jitter * 1.3 + phase) },
  };
}

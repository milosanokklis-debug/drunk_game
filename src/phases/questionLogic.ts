import {
  QUESTION_MAX_BAC,
  QUESTION_ORBIT_BAC_SPEEDUP,
  QUESTION_ORBIT_HZ,
  QUESTION_ORBIT_RX_M,
  QUESTION_ORBIT_RY_M,
  QUESTION_SHRINK_MAX,
} from '../config/tuning';

export interface Offset {
  x: number;
  y: number;
}

export interface ButtonDifficulty {
  scale: number;
  offset: Offset;
}

/** Scale and position of button `index` (of `count`) `t` seconds after it appeared: it circles clockwise on an ellipse, faster and smaller with BAC. */
export function buttonDifficulty(bac: number, index: number, t: number, count = 5): ButtonDifficulty {
  const k = Math.min(1, Math.max(0, bac / QUESTION_MAX_BAC));
  const angle = (index * 2 * Math.PI) / count - 2 * Math.PI * QUESTION_ORBIT_HZ * (1 + k * QUESTION_ORBIT_BAC_SPEEDUP) * t;
  return {
    scale: 1 - k * QUESTION_SHRINK_MAX,
    offset: { x: QUESTION_ORBIT_RX_M * Math.cos(angle), y: QUESTION_ORBIT_RY_M * Math.sin(angle) },
  };
}

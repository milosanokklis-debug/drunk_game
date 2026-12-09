import {
  BLACKOUT_FADE_S,
  BLACKOUT_GAP_JITTER_S,
  BLACKOUT_GAP_S,
  BLACKOUT_LENGTH_S,
  BLACKOUT_MIN_BAC,
  BLUR_CURVE,
  BLUR_FLOOR,
  BLUR_MIN_BAC,
  BLUR_HOLD_S,
  BLUR_PERIOD_S,
  BLUR_RAMP_S,
  CRAZY_BAC,
  CRAZY_GAIN,
  FOG_FAR_M,
  FOG_FAR_MAX_M,
  FOG_NEAR_M,
  FOG_NEAR_MAX_M,
  HEAD_LAG_MAX_RAD,
  HEAD_LAG_TAU_S,
  MAX_BAC_FOR_INTENSITY,
  SPIN_RATE_RAD_S,
  SPIN_ROLL_RAD,
  SPIN_ROLL_RATE_RAD_S,
  SPIN_YAW_RAD,
  SWAY_HZ,
  SWAY_PITCH_RAD,
  SWAY_ROLL_RAD,
  VIGNETTE_MAX_OPACITY,
} from '../config/tuning';

import type { Phase } from '../core/phases';

const TAU = Math.PI * 2;

export function swayRoll(timeS: number, intensity: number): number {
  return intensity * SWAY_ROLL_RAD * Math.sin(TAU * SWAY_HZ * timeS);
}

/** Intensity with the slope multiplied by CRAZY_GAIN past CRAZY_BAC. */
const crazy = (intensity: number) => intensity + (CRAZY_GAIN - 1) * Math.max(0, intensity - CRAZY_BAC / MAX_BAC_FOR_INTENSITY);

export function swayPitch(timeS: number, intensity: number): number {
  return crazy(intensity) * SWAY_PITCH_RAD * Math.sin(TAU * SWAY_HZ * 1.3 * timeS + 1);
}

export function spinYaw(timeS: number, intensity: number): number {
  return crazy(intensity) * SPIN_YAW_RAD * Math.sin(SPIN_RATE_RAD_S * timeS);
}

export function spinRoll(timeS: number, intensity: number): number {
  return crazy(intensity) * SPIN_ROLL_RAD * Math.sin(SPIN_ROLL_RATE_RAD_S * timeS);
}

/** Blur, blackout and spin show only while driving and being tested: not in the menu, crashed, results, the verdict cutscene, or while any text shows. */
export const effectsEnabledFor = (phase: Phase | null, inCutscene: boolean, textShown = false): boolean =>
  !textShown &&
  phase !== 'menu' && phase !== 'crashed' && phase !== 'results' && !(phase === 'verdict' && inCutscene);

const wrap = (angle: number) => angle - TAU * Math.round(angle / TAU);

/** Moves `lagged` toward `head` with a time constant, along the shortest way round. */
export function followAngle(lagged: number, head: number, dt: number): number {
  return lagged + wrap(head - lagged) * (1 - Math.exp(-dt / HEAD_LAG_TAU_S));
}

/** The rotation applied to worldRoot: how far the lagged angle trails the head, capped, scaled. */
export function headLag(lagged: number, head: number, intensity: number): number {
  const trail = wrap(lagged - head);
  return Math.max(-HEAD_LAG_MAX_RAD, Math.min(HEAD_LAG_MAX_RAD, trail)) * intensity;
}

export function fogRange(intensity: number): { near: number; far: number } {
  return {
    near: FOG_NEAR_M + (FOG_NEAR_MAX_M - FOG_NEAR_M) * intensity,
    far: FOG_FAR_M + (FOG_FAR_MAX_M - FOG_FAR_M) * intensity,
  };
}

export function vignetteOpacity(intensity: number): number {
  return intensity * VIGNETTE_MAX_OPACITY;
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export interface BlackoutState {
  /** Seconds until the next blackout; null until scheduled. */
  waitS: number | null;
  /** Seconds into the current blackout; null when there is none. */
  inS: number | null;
}

export function createBlackoutState(): BlackoutState {
  return { waitS: null, inS: null };
}

/** Advances the blackout schedule by `dt` and returns the black overlay's opacity (0..1). Below BLACKOUT_MIN_BAC it resets and returns 0. */
export function blackoutOpacity(state: BlackoutState, dt: number, bac: number, comfort: number, random: () => number): number {
  if (bac <= BLACKOUT_MIN_BAC) {
    state.waitS = state.inS = null;
    return 0;
  }
  const k = Math.min(1, (bac - BLACKOUT_MIN_BAC) / (MAX_BAC_FOR_INTENSITY - BLACKOUT_MIN_BAC));
  if (state.inS === null) {
    state.waitS ??= lerp(BLACKOUT_GAP_S[0], BLACKOUT_GAP_S[1], k) + random() * BLACKOUT_GAP_JITTER_S;
    state.waitS -= dt;
    if (state.waitS > 0) return 0;
    state.waitS = null;
    state.inS = 0;
  }
  state.inS += dt;
  const length = lerp(BLACKOUT_LENGTH_S[0], BLACKOUT_LENGTH_S[1], k) * comfort;
  if (state.inS >= length) {
    state.inS = null;
    return 0;
  }
  return Math.min(1, state.inS / BLACKOUT_FADE_S, (length - state.inS) / BLACKOUT_FADE_S);
}

/** How blurry the view is (0..1): 0 up to BLUR_MIN_BAC, rising fast (ramp to the power BLUR_CURVE) to 1 at MAX_BAC_FOR_INTENSITY, pulsing between BLUR_FLOOR and 1, times the comfort scale. */
export function blurAmount(bac: number, timeS: number, comfort: number): number {
  const k = Math.min(1, Math.max(0, (bac - BLUR_MIN_BAC) / (MAX_BAC_FOR_INTENSITY - BLUR_MIN_BAC))) ** BLUR_CURVE;
  const t = timeS % BLUR_PERIOD_S;
  const pulse = Math.max(0, Math.min(1, t / BLUR_RAMP_S, (2 * BLUR_RAMP_S + BLUR_HOLD_S - t) / BLUR_RAMP_S));
  return k * (BLUR_FLOOR + (1 - BLUR_FLOOR) * pulse) * comfort;
}

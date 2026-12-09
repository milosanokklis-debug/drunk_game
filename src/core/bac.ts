import { MAX_BAC_FOR_INTENSITY } from '../config/tuning';
import type { Input } from './input';

export interface BacEffects {
  setLevel(bac: number): void;
  /** 0 .. 1, already scaled by the comfort setting. */
  intensity(): number;
  /** Moves worldRoot (never the camera); `dt` in seconds. */
  update(dt: number, input: Input): void;
  /** Blur (and the headset haze) shows only while enabled. */
  setBlurEnabled(enabled: boolean): void;
  setBlackoutEnabled(enabled: boolean): void;
  /** World sway and spin apply only while enabled. */
  setMotionEnabled(enabled: boolean): void;
}

export function intensityFor(bac: number, comfortScale: number): number {
  return Math.min(1, Math.max(0, bac / MAX_BAC_FOR_INTENSITY)) * comfortScale;
}

/** Stores the level and computes intensity; moves nothing. */
export function createPlaceholderBac(comfortScale: () => number): BacEffects {
  let level = 0;
  return {
    setLevel(bac) {
      level = bac;
    },
    intensity: () => intensityFor(level, comfortScale()),
    update() {},
    setBlurEnabled() {},
    setBlackoutEnabled() {},
    setMotionEnabled() {},
  };
}

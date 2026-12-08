import {
  FOG_FAR_M,
  FOG_FAR_MAX_M,
  FOG_NEAR_M,
  FOG_NEAR_MAX_M,
  HEAD_LAG_MAX_RAD,
  HEAD_LAG_TAU_S,
  SPIN_RATE_RAD_S,
  SPIN_YAW_RAD,
  SWAY_HZ,
  SWAY_PITCH_RAD,
  SWAY_ROLL_RAD,
  VIGNETTE_MAX_OPACITY,
} from '../config/tuning';

const TAU = Math.PI * 2;

export function swayRoll(timeS: number, intensity: number): number {
  return intensity * SWAY_ROLL_RAD * Math.sin(TAU * SWAY_HZ * timeS);
}

export function swayPitch(timeS: number, intensity: number): number {
  return intensity * SWAY_PITCH_RAD * Math.sin(TAU * SWAY_HZ * 1.3 * timeS + 1);
}

export function spinYaw(timeS: number, intensity: number): number {
  return intensity * SPIN_YAW_RAD * Math.sin(SPIN_RATE_RAD_S * timeS);
}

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

import {
  EYE_HEIGHT_M,
  FINGER_DISTANCE_M,
  FINGER_ON_TARGET_DEG,
  FINGER_PATH_H_M,
  FINGER_PATH_HZ_X,
  FINGER_PATH_HZ_Y,
  FINGER_PATH_W_M,
  FINGER_SPEED_MAX_GAIN,
  MAX_BAC_FOR_INTENSITY,
} from '../config/tuning';
import type { Score } from '../core/run';
import { angleDeg, type Vec3 } from '../services/lookAway';

export interface FingerFrame {
  head: Vec3;
  forward: Vec3;
  ball: Vec3;
}

/** Ball position in rig-local metres `t` seconds into the test: a Lissajous curve in front of the eyes. */
export function ballPath(t: number): Vec3 {
  return {
    x: FINGER_PATH_W_M * Math.sin(2 * Math.PI * FINGER_PATH_HZ_X * t),
    y: EYE_HEIGHT_M + FINGER_PATH_H_M * Math.sin(2 * Math.PI * FINGER_PATH_HZ_Y * t),
    z: -FINGER_DISTANCE_M,
  };
}

/** How fast the ball moves at this BAC: 1 sober, 1 + FINGER_SPEED_MAX_GAIN at MAX_BAC_FOR_INTENSITY and above. */
export function fingerSpeedFactor(bac: number): number {
  return 1 + FINGER_SPEED_MAX_GAIN * Math.min(1, Math.max(0, bac / MAX_BAC_FOR_INTENSITY));
}

/** Percentage of frames whose head direction is within FINGER_ON_TARGET_DEG of the ball. */
export function fingerScore(frames: readonly FingerFrame[]): Score {
  if (frames.length === 0) return { value: 0, detail: 'no frames' };
  const onTarget = frames.filter(({ head, forward, ball }) => {
    const toBall = { x: ball.x - head.x, y: ball.y - head.y, z: ball.z - head.z };
    return angleDeg(forward, toBall) <= FINGER_ON_TARGET_DEG;
  }).length;
  return { value: Math.round((100 * onTarget) / frames.length), detail: `on target ${onTarget}/${frames.length} frames` };
}

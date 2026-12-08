import {
  EYE_HEIGHT_M,
  FINGER_DISTANCE_M,
  FINGER_ON_TARGET_DEG,
  FINGER_PATH_H_M,
  FINGER_PATH_HZ_X,
  FINGER_PATH_HZ_Y,
  FINGER_PATH_W_M,
} from '../config/tuning';
import type { Score } from '../core/run';
import { angleDeg, type Vec3 } from '../services/lookAway';

export interface FingerFrame {
  head: Vec3;
  forward: Vec3;
  glove: Vec3;
}

/** Glove position in rig-local metres `t` seconds into the test: a Lissajous curve in front of the eyes. */
export function glovePath(t: number): Vec3 {
  return {
    x: FINGER_PATH_W_M * Math.sin(2 * Math.PI * FINGER_PATH_HZ_X * t),
    y: EYE_HEIGHT_M + FINGER_PATH_H_M * Math.sin(2 * Math.PI * FINGER_PATH_HZ_Y * t),
    z: -FINGER_DISTANCE_M,
  };
}

/** Percentage of frames whose head direction is within FINGER_ON_TARGET_DEG of the glove. */
export function fingerScore(frames: readonly FingerFrame[]): Score {
  if (frames.length === 0) return { value: 0, detail: 'no frames' };
  const onTarget = frames.filter(({ head, forward, glove }) => {
    const toGlove = { x: glove.x - head.x, y: glove.y - head.y, z: glove.z - head.z };
    return angleDeg(forward, toGlove) <= FINGER_ON_TARGET_DEG;
  }).length;
  return { value: Math.round((100 * onTarget) / frames.length), detail: `on target ${onTarget}/${frames.length} frames` };
}

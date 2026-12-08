import type { Quaternion, Ray, Vector3 } from 'three';

export interface HeadPose {
  position: Vector3;
  quaternion: Quaternion;
}

export interface Input {
  /** World-space head pose. */
  headPose(): HeadPose;
  /** World-space unit vector the head looks along. */
  headForward(): Vector3;
  /** -1 (left) .. 1 (right). */
  steer(): number;
  /** 0 .. 1. */
  brake(): number;
  /** World-space pointing ray for UI hover, or null when there is none. */
  pointer(): Ray | null;
  /** True once per select press (click or trigger); reading it consumes it. */
  consumeSelect(): boolean;
}

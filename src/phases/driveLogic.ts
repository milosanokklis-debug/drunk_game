import {
  DRIVE_AUTO_STOP_S,
  DRIVE_BRAKE_DECEL_MS2,
  DRIVE_BRAKE_THRESHOLD,
  DRIVE_COP_S,
  DRIVE_CRASH_OFF_ROAD_M,
  DRIVE_MAX_S,
  DRIVE_RAMP_S,
} from '../config/tuning';

export type DriveStage = 'cruise' | 'cop' | 'autoStop' | 'done';

/** BAC the effects use `t` seconds into the drive: 0 rising linearly to `target` over DRIVE_RAMP_S. */
export function effectiveBac(t: number, target: number): number {
  return target * Math.min(1, Math.max(0, t / DRIVE_RAMP_S));
}

/** Where the drive is at `t`; `stopped` is true once the car has braked to a standstill. */
export function driveStage(t: number, stopped: boolean): DriveStage {
  if (t >= DRIVE_MAX_S || (stopped && t >= DRIVE_COP_S)) return 'done';
  if (t >= DRIVE_AUTO_STOP_S) return 'autoStop';
  if (t >= DRIVE_COP_S) return 'cop';
  return 'cruise';
}

/** 100 minus the percentage of drive time spent off lane, rounded; 0 after a crash. */
export function driveScore(offLaneS: number, totalS: number, crashed: boolean): number {
  if (crashed) return 0;
  if (totalS <= 0) return 100;
  return Math.round(100 * (1 - offLaneS / totalS));
}

export function isFarOffRoad(distance: number): boolean {
  return distance > DRIVE_CRASH_OFF_ROAD_M;
}

export function speedAfterBraking(speed: number, brake: number, dt: number): number {
  return brake > DRIVE_BRAKE_THRESHOLD ? Math.max(0, speed - DRIVE_BRAKE_DECEL_MS2 * dt) : speed;
}

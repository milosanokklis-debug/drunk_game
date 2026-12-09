import {
  DRIVE_AUTO_STOP_S,
  DRIVE_BRAKE_DECEL_MS2,
  DRIVE_BRAKE_DELAY_MAX_S,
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

/** The brake input as it was DRIVE_BRAKE_DELAY_MAX_S x intensity ago: a drunk foot reacts late. `queue` holds the recent inputs. */
export function delayedBrake(queue: { t: number; brake: number }[], t: number, brake: number, intensity: number): number {
  queue.push({ t, brake });
  const cutoff = t - DRIVE_BRAKE_DELAY_MAX_S * intensity;
  while (queue.length > 1 && queue[1]!.t <= cutoff) queue.shift();
  return queue[0]!.t <= cutoff ? queue[0]!.brake : 0;
}

/** `heading` turned toward `target` (both yaw, radians) the short way round by at most `maxStep`. */
export function turnToward(heading: number, target: number, maxStep: number): number {
  const diff = Math.atan2(Math.sin(target - heading), Math.cos(target - heading));
  return heading + Math.max(-maxStep, Math.min(maxStep, diff));
}


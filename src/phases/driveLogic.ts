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

export const CROSSING_POINTS = 10;
const CROSSING_HYSTERESIS_M = 0.3;

/** 100 minus CROSSING_POINTS per centre-line crossing, never below 0; 0 after a crash. */
export function driveScore(crossings: number, crashed: boolean): number {
  return crashed ? 0 : Math.max(0, 100 - CROSSING_POINTS * crossings);
}

/** Metres right (+) or left (-) of the road centre point `p` that the position (x, z) lies; the inverse of offsetFrom. */
export function signedOffset(p: { x: number; z: number; heading: number }, x: number, z: number): number {
  return (x - p.x) * Math.cos(p.heading) - (z - p.z) * Math.sin(p.heading);
}

export interface Crossings {
  count: number;
  left: boolean;
}

/** A drive starts right of the centreline. */
export function createCrossings(): Crossings {
  return { count: 0, left: false };
}

/** Counts one crossing each time the car goes from the right to more than the hysteresis left of the line, and back once it is as far right. */
export function countCrossing(state: Crossings, offset: number): void {
  if (!state.left && offset < -CROSSING_HYSTERESIS_M) {
    state.left = true;
    state.count++;
  } else if (state.left && offset > CROSSING_HYSTERESIS_M) state.left = false;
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

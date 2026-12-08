import { LOOK_AWAY_ANGLE_DEG, LOOK_AWAY_COOLDOWN_S, LOOK_AWAY_HOLD_S } from '../config/tuning';
import type { GameContext } from '../core/context';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export function angleDeg(a: Vec3, b: Vec3): number {
  const dot = a.x * b.x + a.y * b.y + a.z * b.z;
  const norm = Math.hypot(a.x, a.y, a.z) * Math.hypot(b.x, b.y, b.z);
  if (norm === 0) return 0;
  return (Math.acos(Math.min(1, Math.max(-1, dot / norm))) * 180) / Math.PI;
}

/** Pure timer: `update` returns true on the frame a look-away fires. */
export function createLookAwayDetector() {
  let away = 0;
  let cooldown = 0;
  return {
    update(dt: number, headForward: Vec3, headPos: Vec3, copPos: Vec3): boolean {
      cooldown = Math.max(0, cooldown - dt);
      const toCop = { x: copPos.x - headPos.x, y: copPos.y - headPos.y, z: copPos.z - headPos.z };
      away = angleDeg(headForward, toCop) > LOOK_AWAY_ANGLE_DEG ? away + dt : 0;
      if (away < LOOK_AWAY_HOLD_S || cooldown > 0) return false;
      away = 0;
      cooldown = LOOK_AWAY_COOLDOWN_S;
      return true;
    },
  };
}

let active: { detector: ReturnType<typeof createLookAwayDetector>; copPos: Vec3 } | null = null;

/** Watches the head against `copPos` until `stopLookAway` (the verdict phase calls it); main's loop ticks it. */
export function startLookAway(_ctx: GameContext, copPos: Vec3): void {
  active = { detector: createLookAwayDetector(), copPos };
}

export function stopLookAway(): void {
  active = null;
}

export function lookAwayActive(): boolean {
  return active !== null;
}

export function tickLookAway(dt: number, ctx: GameContext): void {
  if (!active) return;
  if (!active.detector.update(dt, ctx.input.headForward(), ctx.input.headPose().position, active.copPos)) return;
  ctx.run.lookAways++;
  ctx.voice.play('cop_eyes_over_here').catch((error: unknown) => console.warn('cop_eyes_over_here failed to play', error));
}

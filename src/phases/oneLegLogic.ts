import {
  ONE_LEG_DROP_M,
  ONE_LEG_DROP_PENALTY,
  ONE_LEG_DROP_WINDOW_S,
  ONE_LEG_LOOK_PENALTY,
  ONE_LEG_SWAY_PENALTY_PER_CM,
} from '../config/tuning';
import type { Score } from '../core/run';

/** One recorded head pose: seconds, world metres, radians. */
export interface PoseSample {
  t: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Head pointed at the cop this frame; absent means not tracked. */
  onCop?: boolean;
}

function countDrops(samples: readonly PoseSample[]): number {
  let drops = 0;
  let start = 0;
  samples.forEach((s, i) => {
    while (samples[start]!.t < s.t - ONE_LEG_DROP_WINDOW_S) start++;
    let max = -Infinity;
    for (let j = start; j <= i; j++) max = Math.max(max, samples[j]!.y);
    if (max - s.y <= ONE_LEG_DROP_M) return;
    drops++;
    start = i;
  });
  return drops;
}

/** Scores the one-leg stand from head samples; `rigYaw` sets the sideways axis. */
export function oneLegScore(samples: readonly PoseSample[], rigYaw: number): Score {
  if (samples.length === 0) return { value: 0, detail: 'no samples' };
  const rx = Math.cos(rigYaw);
  const rz = -Math.sin(rigYaw);
  const lateral = samples.map((s) => s.x * rx + s.z * rz);
  const mean = lateral.reduce((a, b) => a + b, 0) / lateral.length;
  const swayCm = 100 * Math.sqrt(lateral.reduce((a, v) => a + (v - mean) ** 2, 0) / lateral.length);
  const drops = countDrops(samples);
  const tracked = samples.filter((s) => s.onCop !== undefined);
  const lookPct = tracked.length ? tracked.filter((s) => s.onCop).length / tracked.length : 1;
  const raw = 100 - swayCm * ONE_LEG_SWAY_PENALTY_PER_CM - drops * ONE_LEG_DROP_PENALTY - (1 - lookPct) * ONE_LEG_LOOK_PENALTY;
  const value = Math.round(Math.min(100, Math.max(0, raw)));
  const look = tracked.length ? `, looked at cop ${Math.round(lookPct * 100)}%` : '';
  return { value, detail: `sway ${swayCm.toFixed(1)} cm, ${drops} drops${look}` };
}

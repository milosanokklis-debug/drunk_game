import { BREATHALYZER_LIMIT, VERDICT_ARREST_BELOW, VERDICT_LOOK_AWAY_CAP, VERDICT_LOOK_AWAY_PENALTY, VERDICT_WEIGHTS } from '../config/tuning';
import type { RunState } from '../core/run';

/** Weighted score total minus the capped look-away penalty, clamped to 0..100. */
export function weightedTotal(run: RunState): number {
  const sum = (Object.keys(VERDICT_WEIGHTS) as (keyof typeof VERDICT_WEIGHTS)[]).reduce(
    (acc, key) => acc + (run.scores[key]?.value ?? 0) * VERDICT_WEIGHTS[key],
    0,
  );
  const penalty = Math.min(VERDICT_LOOK_AWAY_CAP, VERDICT_LOOK_AWAY_PENALTY * run.lookAways);
  return Math.min(100, Math.max(0, sum - penalty));
}

export function breathalyzerReading(targetBac: number): string {
  return targetBac.toFixed(2);
}

/** Arrested when the displayed reading is at the legal limit or over, or the score is under VERDICT_ARREST_BELOW. */
export function verdictFor(run: RunState): 'released' | 'arrested' {
  return Number(breathalyzerReading(run.targetBac)) >= BREATHALYZER_LIMIT || weightedTotal(run) < VERDICT_ARREST_BELOW ? 'arrested' : 'released';
}

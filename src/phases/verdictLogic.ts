import { BREATHALYZER_MIN_READING, VERDICT_LOOK_AWAY_CAP, VERDICT_LOOK_AWAY_PENALTY, VERDICT_WEIGHTS } from '../config/tuning';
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

/** The breathalyzer always reads at least the legal limit, so every run ends in arrest. */
export function verdictFor(_run: RunState): 'arrested' {
  return 'arrested';
}

export function breathalyzerReading(targetBac: number): string {
  return Math.max(targetBac, BREATHALYZER_MIN_READING).toFixed(2);
}

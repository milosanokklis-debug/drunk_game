import { PLACEHOLDER_FLASH_MS } from '../config/tuning';
import { PHASES, type Phase, type PhaseHandler } from '../core/phases';

const NEXT: Record<Phase, Phase> = {
  menu: 'drive',
  drive: 'pullover',
  crashed: 'pullover',
  pullover: 'question',
  question: 'test-one-leg',
  'test-one-leg': 'test-finger',
  'test-finger': 'test-reading',
  'test-reading': 'verdict',
  verdict: 'results',
  results: 'menu',
};

export function nextPhase(phase: Phase): Phase {
  return NEXT[phase];
}

const IMPLEMENTED = new Set<Phase>(['menu', 'results', 'drive', 'crashed', 'pullover', 'question', 'test-one-leg', 'test-finger', 'test-reading', 'verdict']);

/** Phases without a real implementation yet. */
export const PLACEHOLDER_PHASES: readonly Phase[] = PHASES.filter(
  (p) => !IMPLEMENTED.has(p),
);

/** Shows the phase name on the rig for PLACEHOLDER_FLASH_MS, then moves to the next phase. */
export function placeholderPhase(phase: Phase): PhaseHandler {
  let elapsedMs = 0;
  return {
    enter(ctx) {
      elapsedMs = 0;
      ctx.ui.message(phase);
    },
    update(dt, ctx) {
      elapsedMs += dt * 1000;
      if (elapsedMs >= PLACEHOLDER_FLASH_MS) ctx.goTo(nextPhase(phase));
    },
    exit(ctx) {
      ctx.ui.clear();
    },
  };
}

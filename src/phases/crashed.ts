import { CRASH_MESSAGE_MS } from '../config/tuning';
import type { PhaseHandler } from '../core/phases';

const SECOND_MESSAGE = "That's the bad ending. Let's continue as if you just got pulled over.";

let elapsedMs = 0;

/** Two crash messages, CRASH_MESSAGE_MS each, then the stop as if pulled over. */
export const crashedPhase: PhaseHandler = {
  enter(ctx) {
    elapsedMs = 0;
    ctx.ui.message('You crashed');
  },
  update(dt, ctx) {
    const before = elapsedMs;
    elapsedMs += dt * 1000;
    if (elapsedMs >= 2 * CRASH_MESSAGE_MS) return ctx.goTo('pullover');
    if (before < CRASH_MESSAGE_MS && elapsedMs >= CRASH_MESSAGE_MS) ctx.ui.message(SECOND_MESSAGE);
  },
  exit(ctx) {
    ctx.ui.clear();
  },
};

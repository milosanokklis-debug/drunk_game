import {
  READING_DONE_H_M,
  READING_DONE_W_M,
  READING_PANEL_H_M,
  READING_PANEL_W_M,
  READING_WORDS,
  READING_WORDS_PER_LINE,
} from '../config/tuning';
import type { PhaseHandler } from '../core/phases';
import { startLookAway } from '../services/lookAway';
import { Button } from '../ui/button';
import { Panel } from '../ui/panel';
import { enterStop, leaveStop, placeRig } from '../world/stopWorld';
import { randomWords, readingScore } from './readingLogic';

let stop: ReturnType<typeof enterStop>;
let elapsed = 0;
let running = false;
let finished = false;

function lines(words: string[]): string[] {
  const out = ['Read out loud, then press Done'];
  for (let i = 0; i < words.length; i += READING_WORDS_PER_LINE) out.push(words.slice(i, i + READING_WORDS_PER_LINE).join(' '));
  return out;
}

/** After the instruction, a clipboard of random words; the time to press Done is scored. */
export const readingPhase: PhaseHandler = {
  enter(ctx) {
    elapsed = 0;
    running = false;
    finished = false;
    stop = enterStop(ctx);
    placeRig(ctx, stop.copFront);
    startLookAway(ctx, stop.copPos);
    ctx.voice
      .play('cop_reading_instr')
      .catch((error: unknown) => console.warn('cop_reading_instr failed to play', error))
      .then(() => {
        const clipboard = new Panel(READING_PANEL_W_M, READING_PANEL_H_M, lines(randomWords(READING_WORDS)));
        const done = new Button('Done', READING_DONE_W_M, READING_DONE_H_M, () => {
          if (finished) return;
          finished = true;
          ctx.run.scores['test-reading'] = readingScore(elapsed);
          ctx.goTo('verdict');
        });
        done.position.set(0, -(READING_PANEL_H_M + READING_DONE_H_M) / 2 - 0.03, 0.01);
        clipboard.add(done);
        ctx.ui.show(clipboard);
        running = true;
      });
  },
  update(dt) {
    stop.stop.copCar.setLights(elapsed);
    if (running && !finished) elapsed += dt;
  },
  exit(ctx) {
    ctx.ui.clear();
    leaveStop(ctx);
  },
};

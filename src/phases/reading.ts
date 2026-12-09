import {
  GARBLE_INTERVAL_S,
  READING_DONE_H_M,
  READING_DONE_W_M,
  READING_PANEL_H_M,
  READING_PANEL_W_M,
  READING_WORDS,
  READING_WORDS_PER_LINE,
} from '../config/tuning';
import { garble } from '../core/garble';
import type { PhaseHandler } from '../core/phases';
import { startLookAway } from '../services/lookAway';
import { Button } from '../ui/button';
import { Panel } from '../ui/panel';
import { enterStop, faceCop, leaveStop, placeRig } from '../world/stopWorld';
import { randomWords, readingScore, readingSway } from './readingLogic';

let stop: ReturnType<typeof enterStop>;
let elapsed = 0;
let running = false;
let finished = false;
let clipboard: Panel | null = null;
let words: string[] = [];
let shown = '';
let garbleTimer = 0;
let shownFor = 0;

function lines(bac: number): string[] {
  const out = ['Read out loud, then press Done'];
  for (let i = 0; i < words.length; i += READING_WORDS_PER_LINE) {
    out.push(words.slice(i, i + READING_WORDS_PER_LINE).map((w) => garble(w, bac)).join(' '));
  }
  return out;
}

/** After the instruction, a clipboard of random words; the time to press Done is scored. */
export const readingPhase: PhaseHandler = {
  enter(ctx) {
    elapsed = 0;
    running = false;
    finished = false;
    clipboard = null;
    stop = enterStop(ctx);
    placeRig(ctx, stop.copFront);
    faceCop(stop, stop.copFront);
    startLookAway(ctx, stop.copPos);
    ctx.voice
      .play('cop_reading_instr')
      .catch((error: unknown) => console.warn('cop_reading_instr failed to play', error))
      .then(() => {
        words = randomWords(READING_WORDS);
        garbleTimer = 0;
        shownFor = 0;
        const first = lines(ctx.run.targetBac);
        shown = first.join('\n');
        const panel = new Panel(READING_PANEL_W_M, READING_PANEL_H_M, first);
        clipboard = panel;
        const done = new Button('Done', READING_DONE_W_M, READING_DONE_H_M, () => {
          if (finished) return;
          finished = true;
          ctx.run.scores['test-reading'] = readingScore(elapsed);
          ctx.goTo('verdict');
        });
        done.position.set(0, -(READING_PANEL_H_M + READING_DONE_H_M) / 2 - 0.03, 0.01);
        panel.add(done);
        ctx.ui.show(panel);
        running = true;
      });
  },
  update(dt, ctx) {
    stop.stop.copCar.setLights(elapsed);
    if (running && !finished) elapsed += dt;
    if (!clipboard) return;
    shownFor += dt;
    const sway = readingSway(ctx.run.targetBac, shownFor);
    clipboard.position.set(sway.x, sway.y, 0);
    garbleTimer += dt;
    if (garbleTimer >= GARBLE_INTERVAL_S) {
      garbleTimer = 0;
      const next = lines(ctx.run.targetBac);
      const key = next.join('\n');
      if (key !== shown) {
        shown = key;
        clipboard.setLines(next);
      }
    }
  },
  exit(ctx) {
    ctx.ui.clear();
    leaveStop(ctx);
  },
};

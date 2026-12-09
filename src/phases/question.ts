import { Group } from 'three';
import { GARBLE_INTERVAL_S, QUESTION_BUTTON_GAP_M, QUESTION_BUTTON_H_M, QUESTION_BUTTON_W_M } from '../config/tuning';
import { garble } from '../core/garble';
import type { LineId } from '../core/voice';
import type { PhaseHandler } from '../core/phases';
import { startLookAway } from '../services/lookAway';
import { Button } from '../ui/button';
import { enterStop, faceCop, leaveStop, placeRig } from '../world/stopWorld';
import { buttonDifficulty } from './questionLogic';

const ANSWERS = ['No', 'Of course not', 'Hecckkk nahh', 'Definitely not', 'Most assuredly not'];

let buttons: Button[] = [];
let stop: ReturnType<typeof enterStop>;
let elapsed = 0;
let answered = false;
let garbleTimer = 0;

function baseY(i: number): number {
  return ((ANSWERS.length - 1) / 2 - i) * QUESTION_BUTTON_GAP_M;
}

/** The cop asks about drinking; five answer buttons shrink, drift and jitter with BAC. */
export const questionPhase: PhaseHandler = {
  enter(ctx) {
    elapsed = 0;
    garbleTimer = 0;
    answered = false;
    stop = enterStop(ctx);
    placeRig(ctx, stop.copFront);
    faceCop(stop, stop.copFront);
    const root = new Group();
    buttons = ANSWERS.map((text, i) => {
      const button = new Button(garble(text, ctx.run.targetBac), QUESTION_BUTTON_W_M, QUESTION_BUTTON_H_M, () => {
        if (answered) return;
        answered = true;
        ctx.run.answer = { text, msToPress: Math.round(elapsed * 1000) };
        ctx.voice
          .play(`player_no_${i + 1}` as LineId)
          .catch((error: unknown) => console.warn(`player_no_${i + 1} failed to play`, error))
          .then(() => ctx.goTo('test-one-leg'));
      });
      button.position.set(0, baseY(i), 0.01);
      root.add(button);
      return button;
    });
    ctx.ui.show(root);
    startLookAway(ctx, stop.copPos);
    ctx.voice.play('cop_ask_drinking').catch((error: unknown) => console.warn('cop_ask_drinking failed to play', error));
  },
  update(dt, ctx) {
    elapsed += dt;
    stop.stop.copCar.setLights(elapsed);
    garbleTimer += dt;
    if (garbleTimer >= GARBLE_INTERVAL_S) {
      garbleTimer = 0;
      buttons.forEach((button, i) => button.setLabel(garble(ANSWERS[i]!, ctx.run.targetBac)));
    }
    buttons.forEach((button, i) => {
      const { scale, drift, jitter } = buttonDifficulty(ctx.run.targetBac, i, elapsed);
      button.position.set(drift.x + jitter.x, baseY(i) + drift.y + jitter.y, 0.01);
      button.scale.set(scale, scale, 1);
    });
  },
  exit(ctx) {
    ctx.ui.clear();
    leaveStop(ctx);
  },
};

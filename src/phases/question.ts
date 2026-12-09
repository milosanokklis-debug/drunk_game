import { Group } from 'three';
import { QUESTION_BUTTON_H_M, QUESTION_BUTTON_W_M } from '../config/tuning';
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

/** The cop asks about drinking; five answer buttons shrink and orbit the player faster with BAC. */
export const questionPhase: PhaseHandler = {
  enter(ctx) {
    elapsed = 0;
    answered = false;
    stop = enterStop(ctx);
    placeRig(ctx, stop.copFront);
    faceCop(stop, stop.copFront);
    const root = new Group();
    buttons = ANSWERS.map((text, i) => {
      const button = new Button(text, QUESTION_BUTTON_W_M, QUESTION_BUTTON_H_M, () => {
        if (answered) return;
        answered = true;
        ctx.run.answer = { text, msToPress: Math.round(elapsed * 1000) };
        ctx.voice
          .play(`player_no_${i + 1}` as LineId)
          .catch((error: unknown) => console.warn(`player_no_${i + 1} failed to play`, error))
          .then(() => ctx.goTo('test-one-leg'));
      });
      button.position.set(0, 0, 0.01);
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
    buttons.forEach((button, i) => {
      const { scale, offset } = buttonDifficulty(ctx.run.targetBac, i, elapsed);
      button.position.set(offset.x, offset.y, 0.01);
      button.scale.set(scale, scale, 1);
    });
  },
  exit(ctx) {
    ctx.ui.clear();
    leaveStop(ctx);
  },
};

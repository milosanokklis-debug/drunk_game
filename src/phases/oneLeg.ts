import { Euler } from 'three';
import { ONE_LEG_DURATION_S, ONE_LEG_LOOK_DEG, ONE_LEG_MESSAGE_S } from '../config/tuning';
import type { PhaseHandler } from '../core/phases';
import { angleDeg, startLookAway } from '../services/lookAway';
import { enterStop, faceCop, leaveStop, placeRig } from '../world/stopWorld';
import { oneLegScore, type PoseSample } from './oneLegLogic';

let stop: ReturnType<typeof enterStop>;
let samples: PoseSample[] = [];
let elapsed = 0;
let running = false;
let finished = false;
let messageUp = true;
const euler = new Euler(0, 0, 0, 'YXZ');

/** Stand on one leg for ONE_LEG_DURATION_S after the instruction; the head's sway, drops and looking at the cop are scored. */
export const oneLegPhase: PhaseHandler = {
  enter(ctx) {
    samples = [];
    elapsed = 0;
    running = false;
    finished = false;
    messageUp = true;
    stop = enterStop(ctx);
    placeRig(ctx, stop.copFront);
    faceCop(stop, stop.copFront);
    startLookAway(ctx, stop.copPos);
    ctx.ui.message('Stand on one leg and look at the cop');
    ctx.voice
      .play('cop_one_leg_instr')
      .catch((error: unknown) => console.warn('cop_one_leg_instr failed to play', error))
      .then(() => (running = true));
  },
  update(dt, ctx) {
    stop.stop.copCar.setLights(elapsed);
    if (!running || finished) return;
    elapsed += dt;
    if (messageUp && elapsed >= ONE_LEG_MESSAGE_S) {
      messageUp = false;
      ctx.ui.clear();
    }
    const { position, quaternion } = ctx.input.headPose();
    euler.setFromQuaternion(quaternion);
    const toCop = { x: stop.copPos.x - position.x, y: stop.copPos.y - position.y, z: stop.copPos.z - position.z };
    const onCop = angleDeg(ctx.input.headForward(), toCop) <= ONE_LEG_LOOK_DEG;
    samples.push({ t: elapsed, x: position.x, y: position.y, z: position.z, yaw: euler.y, pitch: euler.x, onCop });
    if (elapsed < ONE_LEG_DURATION_S) return;
    finished = true;
    ctx.run.scores['test-one-leg'] = oneLegScore(samples, stop.copFront.yaw);
    ctx.voice
      .play('cop_one_leg_done')
      .catch((error: unknown) => console.warn('cop_one_leg_done failed to play', error))
      .then(() => ctx.goTo('test-finger'));
  },
  exit(ctx) {
    ctx.ui.clear();
    leaveStop(ctx);
  },
};

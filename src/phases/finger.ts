import { BoxGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { COLORS, FINGER_DURATION_S, FINGER_GLOVE_M } from '../config/tuning';
import type { PhaseHandler } from '../core/phases';
import { startLookAway } from '../services/lookAway';
import { enterStop, leaveStop, placeRig } from '../world/stopWorld';
import { fingerScore, glovePath, type FingerFrame } from './fingerLogic';

let stop: ReturnType<typeof enterStop>;
let glove: Mesh<BoxGeometry, MeshBasicMaterial>;
let frames: FingerFrame[] = [];
let elapsed = 0;
let running = false;
let finished = false;

/** Follow the green glove with the eyes for FINGER_DURATION_S; frames looking at it are scored. */
export const fingerPhase: PhaseHandler = {
  enter(ctx) {
    frames = [];
    elapsed = 0;
    running = false;
    finished = false;
    stop = enterStop(ctx);
    placeRig(ctx, stop.copFront);
    startLookAway(ctx, stop.copPos);
    glove = new Mesh(
      new BoxGeometry(FINGER_GLOVE_M, FINGER_GLOVE_M, FINGER_GLOVE_M),
      new MeshBasicMaterial({ color: COLORS.glove, fog: false }),
    );
    glove.name = 'finger-glove';
    const start = glovePath(0);
    glove.position.set(start.x, start.y, start.z);
    ctx.rig.add(glove);
    ctx.ui.message('Follow the green glove with your eyes');
    ctx.voice
      .play('cop_finger_instr')
      .catch((error: unknown) => console.warn('cop_finger_instr failed to play', error))
      .then(() => (running = true));
  },
  update(dt, ctx) {
    stop.stop.copCar.setLights(elapsed);
    if (!running || finished) return;
    elapsed += dt;
    const p = glovePath(elapsed);
    glove.position.set(p.x, p.y, p.z);
    const head = ctx.input.headPose().position;
    frames.push({ head, forward: ctx.input.headForward(), glove: glove.getWorldPosition(new Vector3()) });
    if (elapsed < FINGER_DURATION_S) return;
    finished = true;
    ctx.run.scores['test-finger'] = fingerScore(frames);
    ctx.voice
      .play('cop_finger_done')
      .catch((error: unknown) => console.warn('cop_finger_done failed to play', error))
      .then(() => ctx.goTo('test-reading'));
  },
  exit(ctx) {
    ctx.rig.remove(glove);
    glove.geometry.dispose();
    glove.material.dispose();
    ctx.ui.clear();
    leaveStop(ctx);
  },
};

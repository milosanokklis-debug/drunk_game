import { Group, SphereGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { COLORS, FINGER_DURATION_S, FINGER_BALL_M } from '../config/tuning';
import type { PhaseHandler } from '../core/phases';
import { startLookAway } from '../services/lookAway';
import { enterStop, faceCop, leaveStop, placeRig } from '../world/stopWorld';
import { fingerScore, ballPath, fingerSpeedFactor, type FingerFrame } from './fingerLogic';

let stop: ReturnType<typeof enterStop>;
let anchor: Group;
let ball: Mesh<SphereGeometry, MeshBasicMaterial>;
let frames: FingerFrame[] = [];
let elapsed = 0;
let pathT = 0;
let running = false;
let finished = false;

/** Follow the green ball with the eyes for FINGER_DURATION_S; frames looking at it are scored. */
export const fingerPhase: PhaseHandler = {
  enter(ctx) {
    frames = [];
    elapsed = 0;
    pathT = 0;
    running = false;
    finished = false;
    stop = enterStop(ctx);
    placeRig(ctx, stop.copFront);
    faceCop(stop, stop.copFront);
    startLookAway(ctx, stop.copPos);
    ball = new Mesh(
      new SphereGeometry(FINGER_BALL_M, 16, 12),
      new MeshBasicMaterial({ color: COLORS.glove, fog: false }),
    );
    ball.name = 'finger-ball';
    const start = ballPath(0);
    ball.position.set(start.x, start.y, start.z);
    anchor = new Group();
    anchor.position.copy(ctx.rig.position);
    anchor.rotation.copy(ctx.rig.rotation);
    anchor.add(ball);
    ctx.worldRoot.add(anchor);
    ctx.voice
      .play('cop_finger_instr')
      .catch((error: unknown) => console.warn('cop_finger_instr failed to play', error))
      .then(() => (running = true));
  },
  update(dt, ctx) {
    stop.stop.copCar.setLights(elapsed);
    if (!running || finished) return;
    elapsed += dt;
    pathT += dt * fingerSpeedFactor(ctx.run.targetBac);
    const p = ballPath(pathT);
    ball.position.set(p.x, p.y, p.z);
    const head = ctx.input.headPose().position;
    frames.push({ head, forward: ctx.input.headForward(), ball: ball.getWorldPosition(new Vector3()) });
    if (elapsed < FINGER_DURATION_S) return;
    finished = true;
    ctx.run.scores['test-finger'] = fingerScore(frames);
    ctx.voice
      .play('cop_finger_done')
      .catch((error: unknown) => console.warn('cop_finger_done failed to play', error))
      .then(() => ctx.goTo('verdict'));
  },
  exit(ctx) {
    ctx.worldRoot.remove(anchor);
    ball.geometry.dispose();
    ball.material.dispose();
    ctx.ui.clear();
    leaveStop(ctx);
  },
};

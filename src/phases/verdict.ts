import { BackSide, Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { BREATHALYZER_HOLD_S, BREATHALYZER_LIMIT, BREATHALYZER_SIZE_M, BREATHALYZER_Y_M, COLORS, EYE_HEIGHT_M, VERDICT_FADE_MS, VERDICT_HOLD_MS } from '../config/tuning';
import type { GameContext } from '../core/context';
import type { PhaseHandler } from '../core/phases';
import type { LineId } from '../core/voice';
import { stopLookAway } from '../services/lookAway';
import { createBackSeat } from '../world/backSeat';
import { block, lambert } from '../world/blocks';
import { enterStop, faceCop, leaveStop, placeRig, type StopView } from '../world/stopWorld';
import { breathalyzerReading, verdictFor } from './verdictLogic';

const fade = new Mesh(new SphereGeometry(1, 8, 6), new MeshBasicMaterial({ color: '#000', side: BackSide, transparent: true, depthTest: false, fog: false }));
fade.position.y = EYE_HEIGHT_M;
fade.renderOrder = 998;
fade.frustumCulled = false;

const seat = new Group();
seat.add(createBackSeat());
seat.position.set(400, 0, 400);
/** Sitting on the bench facing the cage (-z), eyes below the roof. */
const SEAT_VIEW: StopView = { x: 400, z: 400.1, yaw: 0 };
const SEAT_RIG_Y = -0.45;
const REACH_X = 1.4;

const { w, h, d } = BREATHALYZER_SIZE_M;
const breathalyzer = block(w, h, d, lambert(COLORS.badge), 0, BREATHALYZER_Y_M, 0);
breathalyzer.name = 'breathalyzer';

const F = VERDICT_FADE_MS;
const H = VERDICT_HOLD_MS;

type Stage = 'thinking' | 'breath' | 'released' | 'reach' | 'cutscene';
let stage: Stage;
let elapsedMs = 0;
let totalS = 0;
let cutscene = false;
let slammed = false;
let stop: ReturnType<typeof enterStop>;

function say(ctx: GameContext, id: LineId): Promise<void> {
  return ctx.voice.play(id).catch((error: unknown) => console.warn(`${id} failed to play`, error));
}

/** True from the arrest fade on, until the phase is entered again. */
export const isVerdictCutscene = (): boolean => stage === 'cutscene';

const HOLD_MS = BREATHALYZER_HOLD_S * 1000;

/** Shows the reading after one hold, then after another releases or arrests (cutscene). */
function breathe(dt: number, ctx: GameContext): void {
  const before = elapsedMs;
  elapsedMs += dt * 1000;
  if (before < HOLD_MS && elapsedMs >= HOLD_MS) {
    const over = Number(breathalyzerReading(ctx.run.targetBac)) >= BREATHALYZER_LIMIT;
    ctx.ui.message(`Reading: ${breathalyzerReading(ctx.run.targetBac)}.${over ? ' Over the limit.' : ''}`);
  }
  if (elapsedMs < 2 * HOLD_MS) return;
  ctx.run.verdict = verdictFor(ctx.run);
  if (ctx.run.verdict === 'released') {
    stage = 'released';
    ctx.ui.message("You're good to go");
    say(ctx, 'cop_released').then(() => ctx.goTo('results'));
    return;
  }
  stage = 'reach';
  say(ctx, 'cop_arrested').then(() => {
    stage = 'cutscene';
    elapsedMs = 0;
    fade.material.opacity = 0;
    ctx.rig.add(fade);
  });
}

/** Cop pauses and breathalyzes the player; released ends on the road, arrested fades into the back seat. */
export const verdictPhase: PhaseHandler = {
  enter(ctx) {
    stopLookAway();
    stage = 'thinking';
    elapsedMs = 0;
    totalS = 0;
    cutscene = false;
    slammed = false;
    stop = enterStop(ctx);
    placeRig(ctx, stop.copFront);
    faceCop(stop, stop.copFront);
    say(ctx, 'cop_thinking').then(() => {
      stage = 'breath';
      elapsedMs = 0;
      stop.stop.cop.nodes.rightArm.rotation.x = REACH_X;
      stop.stop.cop.nodes.rightArm.add(breathalyzer);
      ctx.ui.message('Blow into this');
    });
  },
  update(dt, ctx) {
    stop.stop.copCar.setLights((totalS += dt));
    if (stage === 'breath') return breathe(dt, ctx);
    if (stage !== 'cutscene') return;
    elapsedMs += dt * 1000;
    if (!cutscene && elapsedMs >= F) {
      cutscene = true;
      ctx.worldRoot.add(seat);
      placeRig(ctx, SEAT_VIEW);
      ctx.rig.position.y = SEAT_RIG_Y;
    }
    fade.material.opacity = elapsedMs < F ? elapsedMs / F : Math.max(0, 1 - (elapsedMs - F) / F);
    if (!slammed && elapsedMs >= 2 * F) {
      slammed = true;
      ctx.doorSlam?.();
    }
    if (elapsedMs >= 2 * F + H) ctx.goTo('results');
  },
  exit(ctx) {
    ctx.rig.remove(fade);
    ctx.worldRoot.remove(seat);
    ctx.rig.position.y = 0;
    stop.stop.cop.nodes.rightArm.rotation.x = 0;
    stop.stop.cop.nodes.rightArm.remove(breathalyzer);
    ctx.ui.clear();
    leaveStop(ctx);
  },
};

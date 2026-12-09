import { BackSide, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { EYE_HEIGHT_M, PULLOVER_FADE_MS, PULLOVER_HOLD_MS } from '../config/tuning';
import type { PhaseHandler } from '../core/phases';
import { enterStop, faceCop, leaveStop, placeRig } from '../world/stopWorld';

/** Black sphere around the head: fading it never touches the camera. */
const fade = new Mesh(new SphereGeometry(1, 8, 6), new MeshBasicMaterial({ color: '#000', side: BackSide, transparent: true, depthTest: false, fog: false }));
fade.position.y = EYE_HEIGHT_M;
fade.renderOrder = 998;
fade.frustumCulled = false;

let elapsedMs = 0;
let cut = false;
let stop: ReturnType<typeof enterStop>;

const F = PULLOVER_FADE_MS;
const H = PULLOVER_HOLD_MS;

/** Opacity over time: in (shoulder), hold, out, [cut], in (cop), hold. */
function opacityAt(ms: number): number {
  if (ms < F) return 1 - ms / F;
  if (ms < F + H) return 0;
  if (ms < 2 * F + H) return (ms - F - H) / F;
  if (ms < 3 * F + H) return 1 - (ms - 2 * F - H) / F;
  return 0;
}

/** Fade cutscene: the shoulder, then the player standing in front of the cop; goes to the question. */
export const pulloverPhase: PhaseHandler = {
  enter(ctx) {
    elapsedMs = 0;
    cut = false;
    stop = enterStop(ctx);
    faceCop(stop);
    placeRig(ctx, stop.shoulder);
    fade.material.opacity = 1;
    ctx.rig.add(fade);
  },
  update(dt, ctx) {
    elapsedMs += dt * 1000;
    stop.stop.copCar.setLights(elapsedMs / 1000);
    if (!cut && elapsedMs >= 2 * F + H) {
      cut = true;
      placeRig(ctx, stop.copFront);
    }
    fade.material.opacity = opacityAt(elapsedMs);
    if (elapsedMs >= 3 * F + 2 * H) ctx.goTo('question');
  },
  exit(ctx) {
    ctx.rig.remove(fade);
    leaveStop(ctx);
  },
};

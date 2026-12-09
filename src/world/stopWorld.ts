import { ROAD_WIDTH_M, FOREST_SEED, STOP_CAR_OFFSET_M, STOP_PLAYER_DISTANCE_M, STOP_S, DRIVER_EYE } from '../config/tuning';
import type { GameContext } from '../core/context';
import { createRoad, offsetFrom } from './road';
import { createRoadMesh } from './roadMesh';
import { createStopScene } from './stopScene';
import { createForest } from './trees';

export interface StopView {
  x: number;
  z: number;
  yaw: number;
}

function build() {
  const road = createRoad();
  const stop = createStopScene(road, STOP_S);
  const behind = road.centerAt(STOP_S - 18);
  const cop = offsetFrom(road.centerAt(STOP_S - DRIVER_EYE.z), ROAD_WIDTH_M / 2 + STOP_CAR_OFFSET_M + 1.35);
  const heading = road.centerAt(STOP_S - DRIVER_EYE.z).heading;
  const windowYaw = stop.cop.group.rotation.y;
  return {
    stop,
    windowYaw,
    scenery: [createRoadMesh(road), createForest(road, FOREST_SEED).mesh, stop.group],
    shoulder: { ...offsetFrom(behind, ROAD_WIDTH_M / 2 - 1), yaw: behind.heading } satisfies StopView,
    /** The player stands STOP_PLAYER_DISTANCE_M behind the cop along the road (the car is in front of the cop), facing it. */
    copFront: {
      x: cop.x + Math.sin(heading) * STOP_PLAYER_DISTANCE_M,
      z: cop.z + Math.cos(heading) * STOP_PLAYER_DISTANCE_M,
      yaw: heading,
    } satisfies StopView,
    copPos: { x: cop.x, y: 1.4, z: cop.z },
  };
}

let world: ReturnType<typeof build> | null = null;

/** Adds the roadside stop (road, forest, cars, cop) to the world; built once, so `?phase=question` needs no drive. */
export function enterStop(ctx: GameContext) {
  world ??= build();
  ctx.worldRoot.add(...world.scenery);
  return world;
}

export function leaveStop(ctx: GameContext): void {
  if (world) ctx.worldRoot.remove(...world.scenery);
}

export function placeRig(ctx: GameContext, view: StopView): void {
  ctx.rig.position.set(view.x, 0, view.z);
  ctx.rig.rotation.set(0, view.yaw, 0);
}

/** Turns the cop to face `at`, or back to the car window when `at` is omitted. */
export function faceCop(w: ReturnType<typeof enterStop>, at?: StopView): void {
  w.stop.cop.group.rotation.y = at ? Math.atan2(w.copPos.x - at.x, w.copPos.z - at.z) : w.windowYaw;
}

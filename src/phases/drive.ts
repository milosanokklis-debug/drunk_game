import type { Group, Object3D } from 'three';
import {
  CRUISE_SPEED_MS,
  DRIVE_CAR_RADIUS_M,
  DRIVE_COP_GAP_M,
  DRIVE_LANE_M,
  DRIVE_STEER_LATERAL_MS,
  DRIVE_STOP_LANE_M,
  DRIVER_EYE,
  EYE_HEIGHT_M,
  FOREST_SEED,
  RIG_START_Z,
  ROAD_OFF_MARGIN_M,
  STEERING_WHEEL_MAX_RAD,
} from '../config/tuning';
import type { GameContext } from '../core/context';
import type { PhaseHandler } from '../core/phases';
import { createSteerState, steerResponse, type SteerState } from '../effects/steering';
import { createCopCar } from '../world/copCar';
import { createPlayerCar } from '../world/playerCar';
import { createRoad, offsetFrom } from '../world/road';
import { createRoadMesh } from '../world/roadMesh';
import { createForest, hitsTree } from '../world/trees';
import { driveScore, driveStage, effectiveBac, isFarOffRoad, speedAfterBraking } from './driveLogic';

function buildWorld() {
  const road = createRoad();
  const forest = createForest(road, FOREST_SEED);
  const { cockpit } = createPlayerCar();
  cockpit.position.set(-DRIVER_EYE.x, EYE_HEIGHT_M - DRIVER_EYE.y, -DRIVER_EYE.z);
  const wheel = cockpit.getObjectByName('steeringWheel');
  if (!wheel) throw new Error('player car cockpit has no steeringWheel');
  return { road, scenery: [createRoadMesh(road), forest.mesh], colliders: forest.colliders, cockpit, wheel, cop: createCopCar() };
}

let world: ReturnType<typeof buildWorld> | null = null;

interface Car {
  s: number;
  lateral: number;
  speed: number;
  steer: SteerState;
}

let t = 0;
let offLaneS = 0;
let copShown = false;
let car: Car = { s: 0, lateral: DRIVE_LANE_M, speed: CRUISE_SPEED_MS, steer: createSteerState() };

function place(o: Object3D, s: number, lateral: number): void {
  const p = world!.road.centerAt(s);
  const { x, z } = offsetFrom(p, lateral);
  o.position.set(x, 0, z);
  o.rotation.y = p.heading;
}

function moveRig(rig: Group): void {
  place(rig, car.s, car.lateral);
  rig.translateX(DRIVER_EYE.x);
  rig.translateZ(DRIVER_EYE.z);
  rig.position.y = DRIVER_EYE.y - EYE_HEIGHT_M;
}

function finish(ctx: GameContext): void {
  ctx.run.crashed = false;
  ctx.run.scores.drive = { value: driveScore(offLaneS, t, false), detail: `${offLaneS.toFixed(1)} s off lane` };
  ctx.goTo('pullover');
}

/** Cockpit drive at cruise speed along the road; steering moves the car across it. */
export const drivePhase: PhaseHandler = {
  enter(ctx) {
    world ??= buildWorld();
    t = 0;
    offLaneS = 0;
    copShown = false;
    car = { s: 0, lateral: DRIVE_LANE_M, speed: CRUISE_SPEED_MS, steer: createSteerState() };
    ctx.bac.setLevel(0);
    ctx.worldRoot.add(...world.scenery);
    ctx.rig.add(world.cockpit);
    moveRig(ctx.rig);
  },
  update(dt, ctx) {
    const w = world!;
    t += dt;
    const stage = driveStage(t, car.speed <= 0);
    if (stage === 'done') return finish(ctx);
    ctx.bac.setLevel(effectiveBac(t, ctx.run.targetBac));

    const steer = steerResponse(ctx.input.steer(), car.steer, dt, ctx.bac.intensity());
    if (stage === 'autoStop') {
      const toLane = DRIVE_STOP_LANE_M - car.lateral;
      car.lateral += Math.sign(toLane) * Math.min(Math.abs(toLane), DRIVE_STEER_LATERAL_MS * dt);
      car.speed = speedAfterBraking(car.speed, 1, dt);
    } else {
      car.lateral += steer * DRIVE_STEER_LATERAL_MS * (car.speed / CRUISE_SPEED_MS) * dt;
      if (stage === 'cop') car.speed = speedAfterBraking(car.speed, ctx.input.brake(), dt);
    }
    car.s += car.speed * dt;
    w.wheel.rotation.z = -steer * STEERING_WHEEL_MAX_RAD;
    moveRig(ctx.rig);

    const { x, z } = offsetFrom(w.road.centerAt(car.s), car.lateral);
    if (hitsTree(x, z, DRIVE_CAR_RADIUS_M, w.colliders) || isFarOffRoad(w.road.distanceTo(x, z))) {
      ctx.run.crashed = true;
      ctx.run.scores.drive = { value: driveScore(offLaneS, t, true), detail: 'Crashed' };
      return ctx.goTo('crashed');
    }
    if (w.road.isOffRoad(x, z, ROAD_OFF_MARGIN_M)) offLaneS += dt;

    if (stage !== 'cruise') {
      if (!copShown) {
        copShown = true;
        ctx.worldRoot.add(w.cop.group);
        ctx.siren?.start();
        ctx.voice.play('cop_pull_over').catch((error: unknown) => console.warn('cop_pull_over failed to play', error));
      }
      place(w.cop.group, car.s - DRIVE_COP_GAP_M, car.lateral);
      w.cop.setLights(t);
    }
  },
  exit(ctx) {
    const w = world!;
    ctx.worldRoot.remove(...w.scenery, w.cop.group);
    ctx.rig.remove(w.cockpit);
    ctx.rig.position.set(0, 0, RIG_START_Z);
    ctx.rig.rotation.set(0, 0, 0);
    ctx.siren?.stop();
    ctx.bac.setLevel(ctx.run.targetBac);
  },
};

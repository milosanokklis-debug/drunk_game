import type { Group, Object3D } from 'three';
import {
  CRUISE_SPEED_MS,
  DRIVE_CAR_RADIUS_M,
  DRIVE_AUTO_AIM_M,
  DRIVE_COP_GAP_M,
  DRIVE_LANE_M,
  DRIVE_PULL_RAD_S,
  DRIVE_STOP_LANE_M,
  DRIVE_YAW_RATE_RAD_S,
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
import {
  countCrossing,
  createCrossings,
  delayedBrake,
  driveScore,
  driveStage,
  effectiveBac,
  isFarOffRoad,
  signedOffset,
  speedAfterBraking,
  turnToward,
} from './driveLogic';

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
  x: number;
  z: number;
  /** Yaw (rotation.y); forward is (-sin, -cos). */
  heading: number;
  speed: number;
  /** Road position nearest the car, for the timeline and the cop. */
  s: number;
  steer: SteerState;
  brakes: { t: number; brake: number }[];
  /** -1 pulls left, 1 right; chosen once per drive. */
  pullSide: number;
}

let t = 0;
let offLaneS = 0;
let copShown = false;
let crossings = createCrossings();
let car: Car;

function startCar(): Car {
  const start = world!.road.centerAt(0);
  return {
    ...offsetFrom(start, DRIVE_LANE_M),
    heading: start.heading,
    speed: CRUISE_SPEED_MS,
    s: 0,
    steer: createSteerState(),
    brakes: [],
    pullSide: Math.random() < 0.5 ? -1 : 1,
  };
}

function place(o: Object3D, s: number, lateral: number): void {
  const p = world!.road.centerAt(s);
  const { x, z } = offsetFrom(p, lateral);
  o.position.set(x, 0, z);
  o.rotation.y = p.heading;
}

function moveRig(rig: Group): void {
  rig.position.set(car.x, 0, car.z);
  rig.rotation.set(0, car.heading, 0);
  rig.translateX(DRIVER_EYE.x);
  rig.translateZ(DRIVER_EYE.z);
  rig.position.y = DRIVER_EYE.y - EYE_HEIGHT_M;
}

function finish(ctx: GameContext): void {
  ctx.run.crashed = false;
  ctx.run.scores.drive = { value: driveScore(crossings.count, false), detail: `${crossings.count} centre-line crossing${crossings.count === 1 ? '' : 's'}, ${offLaneS.toFixed(1)} s off lane` };
  ctx.goTo('pullover');
}

/** Cockpit drive at cruise speed; the player steers the car through the bends, drunk it pulls to one side and brakes late. */
export const drivePhase: PhaseHandler = {
  enter(ctx) {
    world ??= buildWorld();
    t = 0;
    offLaneS = 0;
    copShown = false;
    crossings = createCrossings();
    car = startCar();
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

    const intensity = ctx.bac.intensity();
    const steer = steerResponse(ctx.input.steer(), car.steer, dt, intensity);
    const maxTurn = DRIVE_YAW_RATE_RAD_S * (car.speed / CRUISE_SPEED_MS) * dt;
    if (stage === 'autoStop') {
      const aim = offsetFrom(w.road.centerAt(car.s + DRIVE_AUTO_AIM_M), DRIVE_STOP_LANE_M);
      car.heading = turnToward(car.heading, Math.atan2(car.x - aim.x, car.z - aim.z), maxTurn);
      car.speed = speedAfterBraking(car.speed, 1, dt);
    } else {
      car.heading += -steer * maxTurn + DRIVE_PULL_RAD_S * intensity * car.pullSide * dt;
      if (stage === 'cop') car.speed = speedAfterBraking(car.speed, delayedBrake(car.brakes, t, ctx.input.brake(), intensity), dt);
    }
    car.x -= Math.sin(car.heading) * car.speed * dt;
    car.z -= Math.cos(car.heading) * car.speed * dt;
    car.s = w.road.nearestS(car.x, car.z);
    w.wheel.rotation.z = -steer * STEERING_WHEEL_MAX_RAD;
    moveRig(ctx.rig);

    const { x, z } = car;
    if (hitsTree(x, z, DRIVE_CAR_RADIUS_M, w.colliders) || isFarOffRoad(w.road.distanceTo(x, z))) {
      ctx.run.crashed = true;
      ctx.run.scores.drive = { value: driveScore(crossings.count, true), detail: 'Crashed' };
      return ctx.goTo('crashed');
    }
    countCrossing(crossings, signedOffset(w.road.centerAt(car.s), x, z));
    if (w.road.isOffRoad(x, z, ROAD_OFF_MARGIN_M)) offLaneS += dt;

    if (stage !== 'cruise') {
      if (!copShown) {
        copShown = true;
        ctx.worldRoot.add(w.cop.group);
        ctx.siren?.start();
        ctx.voice.play('cop_pull_over').catch((error: unknown) => console.warn('cop_pull_over failed to play', error));
      }
      place(w.cop.group, car.s - DRIVE_COP_GAP_M, DRIVE_LANE_M);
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

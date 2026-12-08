import { Group, type Object3D } from 'three';
import { DRIVER_EYE, ROAD_WIDTH_M, STOP_CAR_OFFSET_M, STOP_COP_CAR_GAP_M } from '../config/tuning';
import { createCop } from './cop';
import { createCopCar } from './copCar';
import { createPlayerCar } from './playerCar';
import type { Road } from './road';

function place(o: Object3D, road: Road, s: number, lateral: number, yaw = 0): void {
  const p = road.centerAt(s);
  o.position.set(p.x + Math.cos(p.heading) * lateral, 0, p.z - Math.sin(p.heading) * lateral);
  o.rotation.y = p.heading + yaw;
}

/** Roadside stop at road position `s`: player car pulled onto the right shoulder, cop car behind, cop at the passenger window. */
export function createStopScene(road: Road, s: number) {
  const carLateral = ROAD_WIDTH_M / 2 + STOP_CAR_OFFSET_M;
  const player = createPlayerCar();
  const playerRoot = new Group();
  playerRoot.add(player.exterior, player.cockpit);
  place(playerRoot, road, s, carLateral);
  const copCar = createCopCar();
  place(copCar.group, road, s - STOP_COP_CAR_GAP_M, carLateral);
  const cop = createCop();
  place(cop.group, road, s - DRIVER_EYE.z, carLateral + 1.35, Math.PI / 2);
  const group = new Group();
  group.add(playerRoot, copCar.group, cop.group);
  return { group, player, copCar, cop };
}

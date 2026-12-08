import { Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ROAD_WIDTH_M } from '../src/config/tuning';
import { createBackSeat } from '../src/world/backSeat';
import { createCop } from '../src/world/cop';
import { createRoad } from '../src/world/road';
import { createStopScene } from '../src/world/stopScene';
import { expectQuestBudget } from './questBudget';

const worldPos = (o: { getWorldPosition(v: Vector3): Vector3 }) => o.getWorldPosition(new Vector3());

describe('cop, back seat, stop scene (step 4)', () => {
  it('cop has posable arms, a fingertip, a clipboard and a page', () => {
    const cop = createCop();
    for (const key of ['leftArm', 'rightArm', 'fingertip', 'clipboard', 'page'] as const) expect(cop.nodes[key]).toBeDefined();
    expect(cop.nodes.page).toBeInstanceOf(Mesh);
    expectQuestBudget(cop.group);
  });

  it('rotating the right arm moves the fingertip', () => {
    const { group, nodes } = createCop();
    group.updateMatrixWorld(true);
    const before = worldPos(nodes.fingertip);
    nodes.rightArm.rotation.x = -Math.PI / 2;
    group.updateMatrixWorld(true);
    expect(worldPos(nodes.fingertip).distanceTo(before)).toBeGreaterThan(0.3);
  });

  it('the fingertip sits on a green glove', () => {
    const { nodes } = createCop();
    const glove = nodes.fingertip.parent?.getObjectByName('glove');
    expect(glove).toBeInstanceOf(Mesh);
    const color = ((glove as Mesh).material as MeshLambertMaterial).color;
    expect(color.g).toBeGreaterThan(color.r * 2);
    expect(color.g).toBeGreaterThan(color.b * 2);
  });

  it('back seat has a cage of at least 4 bars', () => {
    const seat = createBackSeat();
    const bars: unknown[] = [];
    seat.traverse((o) => o.name === 'cageBar' && bars.push(o));
    expect(bars.length).toBeGreaterThanOrEqual(4);
    expectQuestBudget(seat);
  });

  it('stop scene: cop car behind the player car, everything on the shoulder', () => {
    const road = createRoad();
    const s = 60;
    const scene = createStopScene(road, s);
    scene.group.updateMatrixWorld(true);
    const p = road.centerAt(s);
    const forward = new Vector3(-Math.sin(p.heading), 0, -Math.cos(p.heading));
    const player = worldPos(scene.player.exterior);
    const copCar = worldPos(scene.copCar.group);
    expect(copCar.clone().sub(player).dot(forward)).toBeLessThan(-4);
    const half = ROAD_WIDTH_M / 2;
    for (const o of [scene.player.exterior, scene.copCar.group, scene.cop.group]) {
      const w = worldPos(o);
      const lateral = road.distanceTo(w.x, w.z);
      expect(lateral).toBeGreaterThan(half);
      expect(lateral).toBeLessThanOrEqual(half + 2);
    }
    const cop = worldPos(scene.cop.group);
    expect(road.distanceTo(cop.x, cop.z)).toBeGreaterThan(road.distanceTo(player.x, player.z));
    expectQuestBudget(scene.group);
  });
});

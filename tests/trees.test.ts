import { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { ROAD_WIDTH_M } from '../src/config/tuning';
import { createRoad } from '../src/world/road';
import { createForest, hitsTree } from '../src/world/trees';

const road = createRoad();

describe('forest (step 2)', () => {
  it('is deterministic for a seed and differs for another seed', () => {
    const a = createForest(road, 7).colliders;
    expect(a.length).toBeGreaterThan(100);
    expect(createForest(road, 7).colliders).toEqual(a);
    expect(createForest(road, 8).colliders).not.toEqual(a);
  });

  it('puts no tree on the road (centreline sampled every 5 m)', () => {
    const { colliders } = createForest(road, 7);
    for (let s = 0; s <= road.length; s += 5) {
      const p = road.centerAt(s);
      for (const c of colliders) expect(Math.hypot(c.x - p.x, c.z - p.z)).toBeGreaterThan(ROAD_WIDTH_M / 2 + c.radius);
    }
  });

  it('hitsTree is true at a trunk and false 5 m away', () => {
    const { colliders } = createForest(road, 7);
    const c = colliders[0]!;
    expect(hitsTree(c.x, c.z, 0.5, [c])).toBe(true);
    expect(hitsTree(c.x + 5, c.z, 0.5, [c])).toBe(false);
    expect(hitsTree(c.x + c.radius + 0.4, c.z, 0.5, [c])).toBe(true);
    expect(hitsTree(c.x, c.z, 0.5, colliders)).toBe(true);
    expect(hitsTree(c.x, c.z, 0.5, [])).toBe(false);
  });

  it('is one InstancedMesh with one instance per collider and no shadows', () => {
    const { mesh, colliders } = createForest(road, 7);
    expect(mesh).toBeInstanceOf(InstancedMesh);
    expect(mesh.count).toBe(colliders.length);
    expect(mesh.castShadow || mesh.receiveShadow).toBe(false);
  });
});

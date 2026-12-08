import { BoxGeometry, Color, Float32BufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  COLORS,
  GROUND_SIZE_M,
  ROAD_WIDTH_M,
  TREE_BAND_M,
  TREE_CLEARANCE_M,
  TREE_SCALE_MAX,
  TREE_SCALE_MIN,
  TREE_SPACING_M,
  TREE_TRUNK_RADIUS_M,
} from '../config/tuning';
import type { Road } from './road';

export interface TreeCollider {
  x: number;
  z: number;
  radius: number;
}

/** mulberry32: small seeded PRNG so a seed always gives the same forest. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function coloredBox(w: number, h: number, d: number, y: number, color: string): BoxGeometry {
  const box = new BoxGeometry(w, h, d);
  box.translate(0, y, 0);
  const { r, g, b } = new Color(color);
  box.setAttribute('color', new Float32BufferAttribute(Array.from({ length: box.attributes.position!.count }, () => [r, g, b]).flat(), 3));
  return box;
}

function treeGeometry() {
  const trunk = TREE_TRUNK_RADIUS_M * 2;
  const merged = mergeGeometries([
    coloredBox(trunk, 2.6, trunk, 1.3, COLORS.trunk),
    coloredBox(3.2, 2.4, 3.2, 3.6, COLORS.leaves),
    coloredBox(2, 2, 2, 5.6, COLORS.leavesTop),
  ]);
  if (!merged) throw new Error('tree geometry merge failed');
  return merged;
}

/** Seeded trees along both sides of the road, none on it; one InstancedMesh (one draw call). */
export function createForest(road: Road, seed: number): { mesh: InstancedMesh; colliders: TreeCollider[] } {
  const rand = random(seed);
  const half = ROAD_WIDTH_M / 2;
  const limit = GROUND_SIZE_M / 2 - 5;
  const colliders: TreeCollider[] = [];
  const rotations: number[] = [];
  for (let s = 0; s <= road.length; s += TREE_SPACING_M) {
    for (const side of [1, -1]) {
      const p = road.centerAt(s + rand() * TREE_SPACING_M);
      const offset = side * (half + TREE_CLEARANCE_M + rand() * TREE_BAND_M);
      const x = p.x + Math.cos(p.heading) * offset;
      const z = p.z - Math.sin(p.heading) * offset;
      const scale = TREE_SCALE_MIN + rand() * (TREE_SCALE_MAX - TREE_SCALE_MIN);
      const rotation = rand() * Math.PI;
      if (Math.abs(x) > limit || Math.abs(z) > limit || road.distanceTo(x, z) < half + TREE_CLEARANCE_M) continue;
      colliders.push({ x, z, radius: TREE_TRUNK_RADIUS_M * scale });
      rotations.push(rotation);
    }
  }

  const mesh = new InstancedMesh(treeGeometry(), new MeshLambertMaterial({ vertexColors: true }), colliders.length);
  const matrix = new Matrix4();
  const up = new Vector3(0, 1, 0);
  colliders.forEach((c, i) => {
    const scale = c.radius / TREE_TRUNK_RADIUS_M;
    matrix.compose(new Vector3(c.x, 0, c.z), new Quaternion().setFromAxisAngle(up, rotations[i]!), new Vector3(scale, scale, scale));
    mesh.setMatrixAt(i, matrix);
  });
  mesh.computeBoundingSphere();
  return { mesh, colliders };
}

/** True when a circle of `radius` at (x, z) overlaps any trunk. */
export function hitsTree(x: number, z: number, radius: number, colliders: readonly TreeCollider[]): boolean {
  return colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.radius + radius);
}

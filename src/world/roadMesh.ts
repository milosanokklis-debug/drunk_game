import { BufferGeometry, Float32BufferAttribute, Group, Mesh, type Material } from 'three';
import { COLORS, ROAD_LINE_DASH_M, ROAD_MESH_STEP_M, ROAD_WIDTH_M } from '../config/tuning';
import { basic, lambert } from './blocks';
import { offsetFrom, type Road, type RoadPoint } from './road';

function strip(road: Road, halfWidth: number, y: number, from: number, to: number, out: number[]): void {
  for (let s = from; s < to; s = Math.min(to, s + ROAD_MESH_STEP_M)) {
    const a = road.centerAt(s);
    const b = road.centerAt(Math.min(to, s + ROAD_MESH_STEP_M));
    const corner = (p: RoadPoint, lateral: number) => {
      const { x, z } = offsetFrom(p, lateral);
      return [x, y, z];
    };
    const [al, ar, bl, br] = [corner(a, -halfWidth), corner(a, halfWidth), corner(b, -halfWidth), corner(b, halfWidth)];
    out.push(...al, ...ar, ...bl, ...bl, ...ar, ...br);
  }
}

function ribbonMesh(positions: number[], material: Material): Mesh {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return new Mesh(geometry, material);
}

/** Asphalt ribbon plus a dashed centre line, two draw calls. */
export function createRoadMesh(road: Road): Group {
  const asphalt: number[] = [];
  strip(road, ROAD_WIDTH_M / 2, 0.04, 0, road.length, asphalt);
  const line: number[] = [];
  for (let s = 0; s < road.length; s += ROAD_LINE_DASH_M * 2) strip(road, 0.08, 0.06, s, Math.min(road.length, s + ROAD_LINE_DASH_M), line);
  const group = new Group();
  group.add(ribbonMesh(asphalt, lambert(COLORS.asphalt)), ribbonMesh(line, basic(COLORS.roadLine)));
  return group;
}

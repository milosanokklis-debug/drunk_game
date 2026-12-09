import { ROAD_SEGMENTS, ROAD_START, ROAD_WIDTH_M } from '../config/tuning';

/** A point on the centreline; `heading` is the yaw (rotation.y) that faces along the road, forward = (-sin, -cos). */
export interface RoadPoint {
  x: number;
  z: number;
  heading: number;
}

export interface Road {
  length: number;
  centerAt(s: number): RoadPoint;
  isOffRoad(x: number, z: number, margin?: number): boolean;
  /** Lateral distance from (x, z) to the nearest centreline point. */
  distanceTo(x: number, z: number): number;
  /** Road position s of the centreline point nearest (x, z). */
  nearestS(x: number, z: number): number;
}

interface Segment extends RoadPoint {
  s: number;
  length: number;
  curvature: number;
}

const segments: Segment[] = [];
let cursor: RoadPoint & { s: number } = { x: ROAD_START.x, z: ROAD_START.z, heading: 0, s: 0 };
for (const { lengthM, turnDeg } of ROAD_SEGMENTS) {
  const segment = { ...cursor, length: lengthM, curvature: (turnDeg * Math.PI) / 180 / lengthM };
  segments.push(segment);
  cursor = { ...pointOn(segment, lengthM), s: cursor.s + lengthM };
}

/** Road length in metres. */
export const roadLength = cursor.s;

function pointOn(seg: Segment, t: number): RoadPoint {
  const { x, z, heading: h0, curvature: k } = seg;
  if (k === 0) return { x: x - Math.sin(h0) * t, z: z - Math.cos(h0) * t, heading: h0 };
  const h = h0 + k * t;
  return { x: x + (Math.cos(h) - Math.cos(h0)) / k, z: z + (Math.sin(h0) - Math.sin(h)) / k, heading: h };
}

/** The point `lateral` metres to the right of `p` (negative: left). */
export function offsetFrom(p: RoadPoint, lateral: number): { x: number; z: number } {
  return { x: p.x + Math.cos(p.heading) * lateral, z: p.z - Math.sin(p.heading) * lateral };
}

/** Centreline at `s` metres along the road, clamped to [0, roadLength]. */
export function roadCenterAt(s: number): RoadPoint {
  const clamped = Math.min(roadLength, Math.max(0, s));
  let seg = segments[0]!;
  for (const g of segments) if (g.s <= clamped) seg = g;
  return pointOn(seg, clamped - seg.s);
}

const sampleCount = Math.ceil(roadLength);
const samples = Array.from({ length: sampleCount + 1 }, (_, i) => roadCenterAt((roadLength * i) / sampleCount));

const sampleStep = roadLength / sampleCount;

/** Nearest point on the centreline polyline sampled at most 1 m apart (chord error under 2 cm): its distance and s. */
function nearestOnRoad(x: number, z: number): { distance: number; s: number } {
  let best = { distance: Infinity, s: 0 };
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1]!;
    const b = samples[i]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    const distance = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (distance < best.distance) best = { distance, s: (i - 1 + t) * sampleStep };
  }
  return best;
}

export function distanceToRoad(x: number, z: number): number {
  return nearestOnRoad(x, z).distance;
}

export function nearestRoadS(x: number, z: number): number {
  return nearestOnRoad(x, z).s;
}

/** True when (x, z) is further than half the road width plus `margin` from the centreline, or is not a number. */
export function isOffRoad(x: number, z: number, margin = 0): boolean {
  return !(distanceToRoad(x, z) <= ROAD_WIDTH_M / 2 + margin);
}

export function createRoad(): Road {
  return { length: roadLength, centerAt: roadCenterAt, isOffRoad, distanceTo: distanceToRoad, nearestS: nearestRoadS };
}

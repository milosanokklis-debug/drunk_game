import { describe, expect, it } from 'vitest';
import { CRUISE_SPEED_MS, GROUND_SIZE_M, ROAD_MIN_DRIVE_S, ROAD_OFF_MARGIN_M, ROAD_WIDTH_M } from '../src/config/tuning';
import { createRoad, isOffRoad, nearestRoadS, offsetFrom, roadCenterAt, roadLength } from '../src/world/road';

const DEG = Math.PI / 180;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

describe('road (step 1)', () => {
  it('starts at roadCenterAt(0) and is long enough for the drive', () => {
    const start = roadCenterAt(0);
    expect(start).toEqual(createRoad().centerAt(0));
    expect(roadLength).toBeGreaterThanOrEqual(CRUISE_SPEED_MS * ROAD_MIN_DRIVE_S);
    expect(createRoad().length).toBe(roadLength);
  });

  it('samples 1 m apart stay about 1 m apart with a continuous heading, inside the ground', () => {
    let prev = roadCenterAt(0);
    for (let s = 1; s <= roadLength; s += 1) {
      const p = roadCenterAt(s);
      expect(Math.hypot(p.x - prev.x, p.z - prev.z)).toBeLessThanOrEqual(1.05);
      expect(Math.abs(wrap(p.heading - prev.heading))).toBeLessThan(5 * DEG);
      expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(GROUND_SIZE_M / 2 - 40);
      prev = p;
    }
  });

  it('has at least two sharp bends (over 25 degrees in 10 m)', () => {
    const bends: number[] = [];
    for (let s = 0; s + 10 <= roadLength; s += 1) {
      const turn = Math.abs(wrap(roadCenterAt(s + 10).heading - roadCenterAt(s).heading));
      if (turn > 25 * DEG && !bends.some((b) => s - b < 20)) bends.push(s);
    }
    expect(bends.length).toBeGreaterThanOrEqual(2);
  });

  it('heading is the yaw an Object3D needs to face along the road', () => {
    const a = roadCenterAt(100);
    const b = roadCenterAt(100.5);
    const dir = { x: b.x - a.x, z: b.z - a.z };
    const len = Math.hypot(dir.x, dir.z);
    expect(dir.x / len).toBeCloseTo(-Math.sin(a.heading), 2);
    expect(dir.z / len).toBeCloseTo(-Math.cos(a.heading), 2);
  });

  it('clamps s outside the road', () => {
    expect(roadCenterAt(-5)).toEqual(roadCenterAt(0));
    expect(roadCenterAt(roadLength + 50)).toEqual(roadCenterAt(roadLength));
  });

  it('isOffRoad is false on the centre and true past half width plus margin', () => {
    const half = ROAD_WIDTH_M / 2;
    for (const s of [0, 37, 150, 333, roadLength - 1]) {
      const p = roadCenterAt(s);
      const rx = Math.cos(p.heading);
      const rz = -Math.sin(p.heading);
      expect(isOffRoad(p.x, p.z)).toBe(false);
      expect(isOffRoad(p.x + rx * (half - 0.1), p.z + rz * (half - 0.1))).toBe(false);
      const out = half + ROAD_OFF_MARGIN_M + 0.1;
      expect(isOffRoad(p.x + rx * out, p.z + rz * out, ROAD_OFF_MARGIN_M)).toBe(true);
      expect(isOffRoad(p.x - rx * out, p.z - rz * out, ROAD_OFF_MARGIN_M)).toBe(true);
      expect(isOffRoad(p.x + rx * out, p.z + rz * out, ROAD_OFF_MARGIN_M + 0.2)).toBe(false);
    }
  });
});

describe('road guards (review)', () => {
  it('isOffRoad treats a NaN position as off the road', () => {
    expect(isOffRoad(NaN, 0)).toBe(true);
  });
});

describe('nearestRoadS', () => {
  it('finds s back from a centreline point within 1 m, bends and U-turns included', () => {
    for (let s = 0; s <= roadLength; s += 7.3) {
      const p = roadCenterAt(s);
      expect(Math.abs(nearestRoadS(p.x, p.z) - s)).toBeLessThan(1);
    }
    expect(createRoad().nearestS(roadCenterAt(250).x, roadCenterAt(250).z)).toBeCloseTo(250, 0);
  });

  it('finds s for a point beside the road', () => {
    const p = offsetFrom(roadCenterAt(120), 2);
    expect(Math.abs(nearestRoadS(p.x, p.z) - 120)).toBeLessThan(1);
  });
});


import { describe, expect, it } from 'vitest';
import { oneLegScore, type PoseSample } from '../src/phases/oneLegLogic';

const YAW = 0.7;
const RIGHT = { x: Math.cos(YAW), z: -Math.sin(YAW) };

function record(lateral: (t: number) => number, down: (t: number) => number = () => 0): PoseSample[] {
  const samples: PoseSample[] = [];
  for (let i = 0; i <= 30 * 60; i++) {
    const t = i / 60;
    const s = lateral(t) + 0.003 * Math.sin(7 * t);
    samples.push({ t, x: 2 + RIGHT.x * s, y: 1.6 - down(t), z: -3 + RIGHT.z * s, yaw: YAW, pitch: 0 });
  }
  return samples;
}

function dips(depthM: number) {
  return (t: number) => (Math.abs(t - 10) < 0.5 || Math.abs(t - 20) < 0.5 ? depthM : 0);
}

describe('oneLegScore', () => {
  it('scores a steady head 90 or more', () => {
    expect(oneLegScore(record(() => 0), YAW).value).toBeGreaterThanOrEqual(90);
  });

  it('scores a 15 cm sideways sway clearly lower', () => {
    const steady = oneLegScore(record(() => 0), YAW).value;
    const sway = oneLegScore(record((t) => 0.15 * Math.sin(2 * Math.PI * 0.5 * t)), YAW);
    expect(sway.value).toBeLessThan(steady - 25);
    expect(sway.detail).toMatch(/moved/);
  });

  it('counts movement along the forward axis', () => {
    const steady = oneLegScore(record(() => 0), YAW).value;
    const forward = record(() => 0).map((s) => ({ ...s, x: s.x - Math.sin(YAW) * 0.15 * Math.sin(Math.PI * s.t), z: s.z - Math.cos(YAW) * 0.15 * Math.sin(Math.PI * s.t) }));
    const result = oneLegScore(forward, YAW);
    expect(result.value).toBeLessThan(steady - 25);
    expect(result.detail).toMatch(/moved/);
  });

  it('counts two 12 cm drops but not 5 cm dips', () => {
    const small = oneLegScore(record(() => 0, dips(0.05)), YAW);
    const big = oneLegScore(record(() => 0, dips(0.12)), YAW);
    expect(small.detail).toMatch(/0 drops/);
    expect(big.detail).toMatch(/2 drops/);
    expect(big.value).toBeLessThan(small.value);
  });

  it('clamps to 0 and handles no samples', () => {
    expect(oneLegScore(record((t) => 2 * Math.sin(t)), YAW).value).toBe(0);
    expect(oneLegScore([], YAW).value).toBe(0);
  });

  it('keeps the old score and detail without onCop', () => {
    expect(oneLegScore(record(() => 0), YAW).detail).not.toMatch(/cop/);
  });

  it('does not penalise looking at the cop and reports 100%', () => {
    const base = oneLegScore(record(() => 0), YAW);
    const looked = oneLegScore(record(() => 0).map((s) => ({ ...s, onCop: true })), YAW);
    expect(looked.value).toBe(base.value);
    expect(looked.detail).toMatch(/looked at cop 100%/);
  });

  it('loses 20 points when half the time is looking away', () => {
    const base = oneLegScore(record(() => 0), YAW);
    const half = oneLegScore(record(() => 0).map((s, i, all) => ({ ...s, onCop: i < all.length / 2 })), YAW);
    expect(base.value - half.value).toBe(20);
    expect(half.detail).toMatch(/looked at cop 50%/);
  });
});

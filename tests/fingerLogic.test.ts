import { describe, expect, it } from 'vitest';
import { fingerScore, glovePath, type FingerFrame } from '../src/phases/fingerLogic';

const head = { x: 0, y: 1.6, z: 0 };
const dirTo = (p: { x: number; y: number; z: number }) => ({ x: p.x - head.x, y: p.y - head.y, z: p.z - head.z });
const rotY = (v: { x: number; y: number; z: number }, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: v.x * Math.cos(a) + v.z * Math.sin(a), y: v.y, z: -v.x * Math.sin(a) + v.z * Math.cos(a) };
};

function frames(n: number, forward: (glove: FingerFrame['glove'], i: number) => FingerFrame['forward']): FingerFrame[] {
  return Array.from({ length: n }, (_, i) => {
    const glove = glovePath(i / 10);
    return { head, glove, forward: forward(glove, i) };
  });
}

describe('glovePath', () => {
  it('is a pure function of t that moves in front of the player', () => {
    expect(glovePath(3.3)).toEqual(glovePath(3.3));
    expect(glovePath(1)).not.toEqual(glovePath(2));
    for (let t = 0; t < 30; t += 0.5) expect(glovePath(t).z).toBeLessThan(0);
  });
});

describe('fingerScore', () => {
  it('scores 100 when the head follows the glove exactly', () => {
    expect(fingerScore(frames(300, (g) => dirTo(g))).value).toBe(100);
  });

  it('scores 0 when the head stays 30 degrees off', () => {
    expect(fingerScore(frames(300, (g) => rotY(dirTo(g), 30))).value).toBe(0);
  });

  it('scores 60 when on target for 6 of 10 frames', () => {
    const score = fingerScore(frames(10, (g, i) => (i < 6 ? dirTo(g) : rotY(dirTo(g), 30))));
    expect(score.value).toBe(60);
    expect(score.detail).toMatch(/6\/10/);
  });

  it('scores 0 with no frames', () => {
    expect(fingerScore([]).value).toBe(0);
  });
});

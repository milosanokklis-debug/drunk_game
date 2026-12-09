import { describe, expect, it } from 'vitest';
import { buttonDifficulty } from '../src/phases/questionLogic';
import { createRunState } from '../src/core/run';

const RX = 0.45;
const RY = 0.3;
const onEllipse = (o: { x: number; y: number }) => (o.x / RX) ** 2 + (o.y / RY) ** 2;

describe('buttonDifficulty', () => {
  it('is unscaled at BAC 0', () => {
    expect(buttonDifficulty(0, 3, 4.2).scale).toBe(1);
  });
  it('shrinks more as BAC rises', () => {
    expect(buttonDifficulty(0.16, 0, 1).scale).toBeLessThan(buttonDifficulty(0.08, 0, 1).scale);
    expect(buttonDifficulty(0.08, 0, 1).scale).toBeLessThan(1);
  });
  it('spaces the five buttons evenly on the ellipse at t=0', () => {
    const pts = [0, 1, 2, 3, 4].map((i) => buttonDifficulty(0.1, i, 0).offset);
    pts.forEach((p) => expect(onEllipse(p)).toBeCloseTo(1));
    const angles = pts.map((p) => Math.atan2(p.y / RY, p.x / RX));
    for (let i = 0; i < 5; i++) {
      const d = (angles[(i + 1) % 5]! - angles[i]! + 2 * Math.PI) % (2 * Math.PI);
      expect(d).toBeCloseTo((2 * Math.PI) / 5);
    }
  });
  it('moves every button along the ellipse over time', () => {
    for (let i = 0; i < 5; i++) {
      const a = buttonDifficulty(0.1, i, 0).offset;
      const b = buttonDifficulty(0.1, i, 2).offset;
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.05);
      expect(onEllipse(b)).toBeCloseTo(1);
    }
  });
  it('orbits faster with BAC', () => {
    const step = (bac: number) => {
      const a = buttonDifficulty(bac, 0, 0).offset;
      const b = buttonDifficulty(bac, 0, 0.5).offset;
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    expect(step(0.3)).toBeGreaterThan(step(0));
  });
  it('never jumps between 0.01s steps', () => {
    for (const bac of [0, 0.3]) {
      let prev = buttonDifficulty(bac, 1, 0).offset;
      for (let t = 0.01; t < 10; t += 0.01) {
        const cur = buttonDifficulty(bac, 1, t).offset;
        expect(Math.hypot(cur.x - prev.x, cur.y - prev.y)).toBeLessThan(0.01);
        prev = cur;
      }
    }
  });
  it('is deterministic', () => {
    expect(buttonDifficulty(0.12, 1, 3.3)).toEqual(buttonDifficulty(0.12, 1, 3.3));
  });
});

describe('RunState.answer', () => {
  it('holds text and press time', () => {
    const run = createRunState(0.1, false);
    run.answer = { text: 'No', msToPress: 1200 };
    expect(run.answer.msToPress).toBe(1200);
  });
});

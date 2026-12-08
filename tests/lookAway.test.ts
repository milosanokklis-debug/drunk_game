import { describe, expect, it, vi } from 'vitest';
import { createLookAwayDetector, startLookAway, stopLookAway, tickLookAway } from '../src/services/lookAway';
import { createRunState } from '../src/core/run';
import type { GameContext } from '../src/core/context';

const cop = { x: 0, y: 0, z: -2 };
const head = { x: 0, y: 0, z: 0 };
const at = (deg: number) => ({ x: Math.sin((deg * Math.PI) / 180), y: 0, z: -Math.cos((deg * Math.PI) / 180) });

function run(detector: ReturnType<typeof createLookAwayDetector>, deg: number, seconds: number, dt = 0.5) {
  const fired: number[] = [];
  for (let t = dt; t <= seconds + 1e-9; t += dt) if (detector.update(dt, at(deg), head, cop)) fired.push(t);
  return fired;
}

describe('look-away detector', () => {
  it('fires once after 1.5 s at 120 degrees', () => {
    expect(run(createLookAwayDetector(), 120, 3)).toEqual([1.5]);
  });
  it('does not fire at 1.4 s', () => {
    expect(run(createLookAwayDetector(), 120, 1.4, 0.1)).toEqual([]);
  });
  it('resets the timer when looking back', () => {
    const d = createLookAwayDetector();
    expect(run(d, 120, 1)).toEqual([]);
    expect(run(d, 0, 1)).toEqual([]);
    expect(run(d, 120, 1)).toEqual([]);
  });
  it('blocks a second fire for 8 s, then allows it', () => {
    const fired = run(createLookAwayDetector(), 120, 12);
    expect(fired).toEqual([1.5, 9.5]);
  });
  it('never fires at 90 degrees', () => {
    expect(run(createLookAwayDetector(), 90, 30)).toEqual([]);
  });
});

describe('look-away service', () => {
  it('plays the cop line and counts each fire until stopped', () => {
    const play = vi.fn(() => Promise.resolve());
    const ctx = {
      run: createRunState(0.1, false),
      voice: { play },
      input: { headForward: () => at(150), headPose: () => ({ position: head }) },
    } as unknown as GameContext;
    tickLookAway(2, ctx);
    expect(ctx.run.lookAways).toBe(0);
    startLookAway(ctx, cop);
    tickLookAway(1.5, ctx);
    expect(ctx.run.lookAways).toBe(1);
    expect(play).toHaveBeenCalledWith('cop_eyes_over_here');
    stopLookAway();
    tickLookAway(20, ctx);
    expect(ctx.run.lookAways).toBe(1);
  });
});

import { Group } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { PULLOVER_FADE_MS, PULLOVER_HOLD_MS } from '../src/config/tuning';
import type { GameContext } from '../src/core/context';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { pulloverPhase } from '../src/phases/pullover';
import { enterStop } from '../src/world/stopWorld';

function setup() {
  const goTo = vi.fn<(phase: Phase) => void>();
  const ctx = { worldRoot: new Group(), rig: new Group(), run: createRunState(0.1, false), goTo } as unknown as GameContext;
  const world = enterStop(ctx);
  ctx.worldRoot.remove(...world.scenery);
  return { ctx, goTo, world };
}

const at = (ctx: GameContext) => ({ x: ctx.rig.position.x, z: ctx.rig.position.z, yaw: ctx.rig.rotation.y });

describe('pullover phase', () => {
  it('shows the shoulder, fades, then stands in front of the cop, then asks the question', () => {
    const { ctx, goTo, world } = setup();
    pulloverPhase.enter(ctx);
    expect(at(ctx)).toEqual(world.shoulder);
    const fadeS = PULLOVER_FADE_MS / 1000;
    const holdS = PULLOVER_HOLD_MS / 1000;

    pulloverPhase.update(fadeS + holdS / 2, ctx);
    expect(at(ctx)).toEqual(world.shoulder);
    pulloverPhase.update(holdS / 2 + fadeS + 0.05, ctx);
    expect(at(ctx)).toEqual(world.copFront);
    expect(goTo).not.toHaveBeenCalled();
    expect(ctx.rig.rotation.x).toBe(0);
    expect(ctx.rig.rotation.z).toBe(0);

    pulloverPhase.update(fadeS + holdS + 0.1, ctx);
    expect(goTo).toHaveBeenCalledExactlyOnceWith('question');
    expect(at(ctx)).toEqual(world.copFront);
  });

  it('removes the stop scene and fade on exit', () => {
    const { ctx } = setup();
    pulloverPhase.enter(ctx);
    const childrenIn = ctx.rig.children.length;
    pulloverPhase.exit(ctx);
    expect(ctx.rig.children.length).toBe(childrenIn - 1);
    expect(ctx.worldRoot.children).toHaveLength(0);
  });
});

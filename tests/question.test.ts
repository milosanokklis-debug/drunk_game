import { Group, type Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { GameContext } from '../src/core/context';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import { questionPhase } from '../src/phases/question';
import { lookAwayActive, stopLookAway } from '../src/services/lookAway';
import { Button } from '../src/ui/button';

beforeAll(() => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => g }) });
});

function setup(bac = 0.16) {
  const goTo = vi.fn<(phase: Phase) => void>();
  const play = vi.fn((_id: string) => Promise.resolve());
  let root: Object3D | null = null;
  const ctx = {
    worldRoot: new Group(),
    rig: new Group(),
    run: createRunState(bac, false),
    voice: { play },
    ui: { show: (r: Object3D) => (root = r), message() {}, subtitle() {}, clear() {} },
    goTo,
  } as unknown as GameContext;
  questionPhase.enter(ctx);
  const buttons: Button[] = [];
  root!.traverse((o) => o instanceof Button && buttons.push(o));
  return { ctx, goTo, play, buttons };
}

describe('question phase', () => {
  it('asks, shows five buttons and starts the look-away watch', () => {
    stopLookAway();
    const { play, buttons } = setup();
    expect(play).toHaveBeenCalledWith('cop_ask_drinking');
    expect(buttons).toHaveLength(5);
    expect(lookAwayActive()).toBe(true);
  });

  it('records the answer and press time, plays the line, then moves on', async () => {
    const { ctx, goTo, play, buttons } = setup();
    questionPhase.update(1.25, ctx);
    buttons[2]!.press();
    buttons[0]!.press();
    expect(ctx.run.answer).toEqual({ text: 'Hecckkk nahh', msToPress: 1250 });
    expect(play).toHaveBeenCalledWith('player_no_3');
    expect(play).not.toHaveBeenCalledWith('player_no_1');
    await Promise.resolve();
    await Promise.resolve();
    expect(goTo).toHaveBeenCalledExactlyOnceWith('test-one-leg');
  });

  it('shrinks the buttons at high BAC but not at 0', () => {
    const drunk = setup(0.16);
    questionPhase.update(1.1, drunk.ctx);
    expect(drunk.buttons[0]!.scale.x).toBeLessThan(1);
    const sober = setup(0);
    questionPhase.update(1.1, sober.ctx);
    expect(sober.buttons[0]!.scale.x).toBe(1);
  });

  it('keeps the plain labels at every time', () => {
    const { ctx, buttons } = setup(0.2);
    const labels = () => buttons.map((b) => (b as unknown as { label: string }).label);
    const plain = ['No', 'Of course not', 'Hecckkk nahh', 'Definitely not', 'Most assuredly not'];
    expect(labels()).toEqual(plain);
    questionPhase.update(0.6, ctx);
    expect(labels()).toEqual(plain);
    questionPhase.update(5, ctx);
    expect(labels()).toEqual(plain);
  });

  it('orbits the buttons around the centre', () => {
    const { ctx, buttons } = setup(0.1);
    questionPhase.update(0.1, ctx);
    const before = buttons.map((b) => b.position.clone());
    expect(new Set(before.map((p) => p.x.toFixed(3))).size).toBeGreaterThan(1);
    questionPhase.update(2, ctx);
    buttons.forEach((b, i) => expect(b.position.distanceTo(before[i]!)).toBeGreaterThan(0.05));
    buttons.forEach((b) => expect(b.position.z).toBe(0.01));
  });
});

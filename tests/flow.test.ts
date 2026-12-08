import { describe, expect, it } from 'vitest';
import { PLACEHOLDER_FLASH_MS } from '../src/config/tuning';
import type { GameContext, Ui } from '../src/core/context';
import { PhaseMachine, registerPhase, type Phase } from '../src/core/phases';
import { PLACEHOLDER_PHASES, nextPhase, placeholderPhase } from '../src/phases/placeholder';

function setup() {
  const shown: string[] = [];
  const ui: Ui = { show() {}, message: (text) => shown.push(text), subtitle() {}, clear() {} };
  const ctx = { ui, goTo: (phase: Phase) => machine.goTo(phase) } as GameContext;
  const machine = new PhaseMachine(ctx);
  for (const phase of PLACEHOLDER_PHASES) registerPhase(phase, placeholderPhase(phase));
  registerPhase('results', { enter() {}, update() {}, exit() {} });
  return { machine, shown };
}

describe('placeholder flow (step 5)', () => {
  it('runs from the verdict placeholder to results', () => {
    const { machine, shown } = setup();
    machine.goTo('verdict');
    for (let i = 0; i < 2; i++) machine.update(0.6);
    expect(machine.current).toBe('results');
    expect(shown).toEqual(['verdict']);
  });

  it('holds each placeholder for the flash time', () => {
    const { machine } = setup();
    machine.goTo('verdict');
    machine.update(PLACEHOLDER_FLASH_MS / 1000 - 0.01);
    expect(machine.current).toBe('verdict');
    machine.update(0.02);
    expect(machine.current).toBe('results');
  });

  it('orders the phases', () => {
    expect(nextPhase('crashed')).toBe('pullover');
    expect(nextPhase('drive')).toBe('pullover');
    expect(nextPhase('verdict')).toBe('results');
    expect(PLACEHOLDER_PHASES).not.toContain('menu');
    expect(PLACEHOLDER_PHASES).not.toContain('results');
    expect(PLACEHOLDER_PHASES).not.toContain('drive');
    expect(PLACEHOLDER_PHASES).not.toContain('crashed');
    expect(PLACEHOLDER_PHASES).not.toContain('pullover');
    expect(PLACEHOLDER_PHASES).not.toContain('question');
    expect(PLACEHOLDER_PHASES).not.toContain('test-one-leg');
    expect(PLACEHOLDER_PHASES).not.toContain('test-finger');
    expect(PLACEHOLDER_PHASES).not.toContain('test-reading');
  });
});

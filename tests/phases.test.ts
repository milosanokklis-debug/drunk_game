import { describe, expect, it, vi } from 'vitest';
import { PhaseMachine, registerPhase, type PhaseHandler } from '../src/core/phases';
import type { GameContext } from '../src/core/context';
import { createRunState } from '../src/core/run';

function spyHandler(log: string[], name: string): PhaseHandler {
  return {
    enter: vi.fn(() => log.push(`${name}.enter`)),
    update: vi.fn(() => log.push(`${name}.update`)),
    exit: vi.fn(() => log.push(`${name}.exit`)),
  };
}

describe('PhaseMachine (step 2)', () => {
  it('exits the old phase before entering the new one and updates only the current phase', () => {
    const log: string[] = [];
    const menu = spyHandler(log, 'menu');
    const drive = spyHandler(log, 'drive');
    registerPhase('menu', menu);
    registerPhase('drive', drive);
    const ctx = {} as GameContext;
    const machine = new PhaseMachine(ctx);

    machine.goTo('menu');
    machine.goTo('drive');
    expect(machine.current).toBe('drive');
    expect(log).toEqual(['menu.enter', 'menu.exit', 'drive.enter']);

    machine.update(0.016);
    expect(drive.update).toHaveBeenCalledWith(0.016, ctx);
    expect(menu.update).not.toHaveBeenCalled();
  });

  it('throws when going to an unregistered phase', () => {
    const machine = new PhaseMachine({} as GameContext);
    expect(() => machine.goTo('verdict')).toThrow(/verdict/);
  });

  it('does nothing on update before any phase is entered', () => {
    const machine = new PhaseMachine({} as GameContext);
    expect(() => machine.update(0.016)).not.toThrow();
    expect(machine.current).toBeNull();
  });
});

describe('createRunState (step 2)', () => {
  it('starts a clean run at the chosen BAC', () => {
    const run = createRunState(0.08, true);
    expect(run).toMatchObject({ targetBac: 0.08, reducedEffects: true, crashed: false, lookAways: 0, answer: null, verdict: null });
    expect(run.scores).toEqual({});
  });
});

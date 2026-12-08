import type { GameContext } from './context';

export const PHASES = [
  'menu',
  'drive',
  'crashed',
  'pullover',
  'question',
  'test-one-leg',
  'test-finger',
  'test-reading',
  'verdict',
  'results',
] as const;

export type Phase = (typeof PHASES)[number];

export interface PhaseHandler {
  enter(ctx: GameContext): void;
  update(dt: number, ctx: GameContext): void;
  exit(ctx: GameContext): void;
}

const registry = new Map<Phase, PhaseHandler>();

/** Registers the handler a phase module provides; the last registration for a phase wins. */
export function registerPhase(phase: Phase, handler: PhaseHandler): void {
  registry.set(phase, handler);
}

export function isPhase(value: string): value is Phase {
  return (PHASES as readonly string[]).includes(value);
}

/** Runs one registered phase at a time; `dt` is in seconds. */
export class PhaseMachine {
  current: Phase | null = null;

  constructor(private readonly ctx: GameContext) {}

  goTo(phase: Phase): void {
    const next = registry.get(phase);
    if (!next) throw new Error(`phase "${phase}" is not registered`);
    if (this.current) registry.get(this.current)?.exit(this.ctx);
    this.current = phase;
    next.enter(this.ctx);
  }

  update(dt: number): void {
    if (this.current) registry.get(this.current)?.update(dt, this.ctx);
  }
}

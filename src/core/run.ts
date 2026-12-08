import type { Phase } from './phases';

export interface Score {
  /** 0-100 */
  value: number;
  detail: string;
}

export type TestPhase = Extract<Phase, `test-${string}`>;

export interface RunState {
  targetBac: number;
  reducedEffects: boolean;
  crashed: boolean;
  lookAways: number;
  answer: { text: string; msToPress: number } | null;
  scores: Partial<Record<'drive' | TestPhase, Score>>;
  verdict: 'released' | 'arrested' | null;
}

export function createRunState(targetBac: number, reducedEffects: boolean): RunState {
  return { targetBac, reducedEffects, crashed: false, lookAways: 0, answer: null, scores: {}, verdict: null };
}

import { registerPhase } from '../core/phases';
import type { Score, TestPhase } from '../core/run';
import { Button } from '../ui/button';
import { Panel } from '../ui/panel';
import { weightedTotal } from './verdictLogic';

const SCORES: Record<'drive' | TestPhase, string> = {
  drive: 'Drive',
  'test-one-leg': 'One-leg stand',
  'test-finger': 'Finger to nose',
  'test-reading': 'Reading',
};

const scoreText = (score: Score | undefined) => (score ? `${Math.round(score.value)}/100 (${score.detail})` : '—');

registerPhase('results', {
  enter(ctx) {
    const { run } = ctx;
    const panel = new Panel(1.4, 1.35, [
      run.verdict === 'arrested' ? 'ARRESTED' : 'NOT ARRESTED',
      `BAC: ${run.targetBac.toFixed(2)}${run.reducedEffects ? ' (reduced effects)' : ''}`,
      ...Object.entries(SCORES).map(([key, name]) => `${name}: ${scoreText(run.scores[key as keyof typeof SCORES])}`),
      `Answer: ${run.answer ? `${run.answer.text} (${run.answer.msToPress} ms)` : '—'}`,
      `Look-aways: ${run.lookAways}`,
      `Total: ${Math.round(weightedTotal(run))}/100`,
    ]);
    const again = new Button('Play again', 0.6, 0.13, () => ctx.goTo('menu'));
    again.position.set(0, -0.55, 0.01);
    panel.add(again);
    ctx.ui.show(panel);
  },
  update() {},
  exit(ctx) {
    ctx.ui.clear();
  },
});

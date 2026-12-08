import { registerPhase } from '../core/phases';
import type { Score, TestPhase } from '../core/run';
import { Button } from '../ui/button';
import { Panel } from '../ui/panel';

const TESTS: Record<TestPhase, string> = {
  'test-one-leg': 'One-leg stand',
  'test-finger': 'Finger to nose',
  'test-reading': 'Reading',
};

const scoreText = (score: Score | undefined) => (score ? `${Math.round(score.value)}/100 (${score.detail})` : '—');

registerPhase('results', {
  enter(ctx) {
    const { run } = ctx;
    const panel = new Panel(1.4, 1.15, [
      'Results',
      `Target BAC: ${run.targetBac.toFixed(2)}${run.reducedEffects ? ' (reduced effects)' : ''}`,
      `Verdict: ${run.verdict ?? 'not decided'}`,
      ...Object.entries(TESTS).map(([phase, name]) => `${name}: ${scoreText(run.scores[phase as TestPhase])}`),
      `Answer: ${run.answer ?? '—'}`,
      `Look-aways: ${run.lookAways}`,
    ]);
    const back = new Button('Back to menu', 0.6, 0.13, () => ctx.goTo('menu'));
    back.position.set(0, -0.44, 0.01);
    panel.add(back);
    ctx.ui.show(panel);
  },
  update() {},
  exit(ctx) {
    ctx.ui.clear();
  },
});

import { BAC_OPTIONS } from '../config/tuning';
import type { GameContext } from '../core/context';
import { Button } from '../ui/button';
import { Panel } from '../ui/panel';

const reducedLabel = (on: boolean) => `Reduced effects: ${on ? 'ON' : 'OFF'}`;

/** `?phase=effects` playground (not a Phase): pick a BAC and watch the effects live. */
export function startEffectsPlayground(ctx: GameContext): void {
  const panel = new Panel(1.5, 0.6, ['Effects playground', 'Pick a BAC']);
  const buttons = BAC_OPTIONS.map((bac, i) => {
    const button = new Button(bac.toFixed(2), 0.21, 0.12, () => {
      ctx.run.targetBac = bac;
      ctx.bac.setLevel(bac);
      buttons.forEach((b, j) => b.setActive(BAC_OPTIONS[j] === bac));
    });
    button.position.set((i - (BAC_OPTIONS.length - 1) / 2) * 0.235, 0.02, 0.01);
    button.setActive(bac === ctx.run.targetBac);
    panel.add(button);
    return button;
  });
  const reduced = new Button(reducedLabel(ctx.run.reducedEffects), 0.7, 0.11, () => {
    ctx.run.reducedEffects = !ctx.run.reducedEffects;
    reduced.setLabel(reducedLabel(ctx.run.reducedEffects));
  });
  reduced.position.set(0, -0.2, 0.01);
  panel.add(reduced);
  ctx.ui.show(panel);
}

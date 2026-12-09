import { BAC_OPTIONS, MENU_BAC_BUTTON_SPACING_M, MENU_BAC_BUTTON_W_M } from '../config/tuning';
import { registerPhase } from '../core/phases';
import { createRunState } from '../core/run';
import { Button } from '../ui/button';
import { Panel } from '../ui/panel';

const bacLabel = (bac: number) => bac.toFixed(2);
const reducedLabel = (on: boolean) => `Reduced effects: ${on ? 'ON' : 'OFF'}`;

registerPhase('menu', {
  enter(ctx) {
    let chosen = ctx.run.targetBac;
    const panel = new Panel(1.5, 1.1, [
      'Drunk Drive',
      'Choose a blood alcohol level (BAC)',
      '',
      '',
      '',
      '',
      'Play seated: this simulation can cause motion sickness.',
    ]);

    const bacButtons = BAC_OPTIONS.map((bac, i) => {
      const button = new Button(bacLabel(bac), MENU_BAC_BUTTON_W_M, 0.12, () => {
        chosen = bac;
        bacButtons.forEach((b, j) => b.setActive(BAC_OPTIONS[j] === chosen));
      });
      button.position.set((i - (BAC_OPTIONS.length - 1) / 2) * MENU_BAC_BUTTON_SPACING_M, 0.18, 0.01);
      button.setActive(bac === chosen);
      panel.add(button);
      return button;
    });

    const reduced = new Button(reducedLabel(ctx.run.reducedEffects), 0.7, 0.11, () => {
      ctx.run.reducedEffects = !ctx.run.reducedEffects;
      reduced.setLabel(reducedLabel(ctx.run.reducedEffects));
    });
    reduced.position.set(0, 0.01, 0.01);
    panel.add(reduced);

    const start = new Button('Start', 0.5, 0.14, () => {
      ctx.voice.unlock?.();
      ctx.run = createRunState(chosen, ctx.run.reducedEffects);
      ctx.bac.setLevel(chosen);
      ctx.goTo('drive');
    });
    start.position.set(0, -0.37, 0.01);
    panel.add(start);

    ctx.ui.show(panel);
  },
  update() {},
  exit(ctx) {
    ctx.ui.clear();
  },
});

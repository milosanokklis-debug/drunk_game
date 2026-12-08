import type { Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { GameContext } from '../src/core/context';
import { PhaseMachine } from '../src/core/phases';
import type { Phase } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import '../src/phases/results';
import { Button } from '../src/ui/button';
import { Panel } from '../src/ui/panel';

beforeAll(() => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => g }) });
});

function show(verdict: 'released' | 'arrested') {
  const lines = vi.spyOn(Panel.prototype, 'setLines');
  const goTo = vi.fn<(phase: Phase) => void>();
  let root: Object3D | null = null;
  const run = createRunState(0.12, false);
  run.verdict = verdict;
  run.lookAways = 2;
  run.answer = { text: 'No', msToPress: 1234 };
  run.scores = { drive: { value: 100, detail: 'clean' }, 'test-one-leg': { value: 50, detail: 'swayed' } };
  const ctx = { run, goTo, ui: { show: (r: Object3D) => (root = r), clear() {} } } as unknown as GameContext;
  new PhaseMachine(ctx).goTo('results');
  const buttons: Button[] = [];
  root!.traverse((o) => o instanceof Button && buttons.push(o));
  return { text: lines.mock.calls.at(-1)![0], buttons, goTo, ctx };
}

describe('results phase', () => {
  it('shows ARRESTED with every detail', () => {
    const { text } = show('arrested');
    expect(text[0]).toBe('ARRESTED');
    expect(text).toContain('BAC: 0.12');
    expect(text).toContain('Drive: 100/100 (clean)');
    expect(text).toContain('One-leg stand: 50/100 (swayed)');
    expect(text).toContain('Finger to nose: —');
    expect(text).toContain('Answer: No (1234 ms)');
    expect(text).toContain('Look-aways: 2');
    expect(text).toContain('Total: 34/100');
  });

  it('shows NOT ARRESTED when released', () => {
    expect(show('released').text[0]).toBe('NOT ARRESTED');
  });

  it('Play again goes to the menu', () => {
    const { buttons, goTo } = show('released');
    expect(buttons).toHaveLength(1);
    buttons[0]!.press();
    expect(goTo).toHaveBeenCalledExactlyOnceWith('menu');
  });
});

import { Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createUi } from '../src/ui/ui';
import { effectsEnabledFor } from '../src/effects/math';

beforeAll(() => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => g }) });
});

describe('effectsEnabledFor', () => {
  it('is off in every phase while text shows, and on again without it', () => {
    for (const phase of ['drive', 'pullover', 'question', 'test-finger', 'verdict'] as const) {
      expect(effectsEnabledFor(phase, false, true)).toBe(false);
      expect(effectsEnabledFor(phase, false, false)).toBe(true);
    }
  });

  it('is off for the arrest words, finger and question text from a real ui', () => {
    const ui = createUi(new Object3D());
    ui.message("I'm placing you under arrest");
    for (const phase of ['verdict', 'test-finger', 'question'] as const) expect(effectsEnabledFor(phase, false, ui.isTextShown())).toBe(false);
    ui.clear();
    expect(effectsEnabledFor('verdict', false, ui.isTextShown())).toBe(true);
  });

  it('is off in the menu, crashed, results and the verdict cutscene', () => {
    for (const phase of ['menu', 'crashed', 'results'] as const) expect(effectsEnabledFor(phase, false)).toBe(false);
    expect(effectsEnabledFor('verdict', true)).toBe(false);
  });

  it('is on while driving and being tested', () => {
    for (const phase of ['drive', 'pullover', 'question', 'test-finger', 'verdict'] as const) expect(effectsEnabledFor(phase, false)).toBe(true);
  });
});

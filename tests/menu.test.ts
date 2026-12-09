import type { Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BAC_OPTIONS } from '../src/config/tuning';
import type { GameContext } from '../src/core/context';
import { PhaseMachine } from '../src/core/phases';
import { createRunState } from '../src/core/run';
import '../src/phases/menu';
import { Button } from '../src/ui/button';
import { Panel } from '../src/ui/panel';

beforeAll(() => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => g }) });
});

describe('menu phase', () => {
  it('fits every BAC button inside the panel', () => {
    let root: Object3D | null = null;
    const ctx = { run: createRunState(0.08, false), ui: { show: (r: Object3D) => (root = r), clear() {} } } as unknown as GameContext;
    new PhaseMachine(ctx).goTo('menu');
    const panel = root as unknown as Panel;
    panel.geometry.computeBoundingBox();
    const halfPanel = panel.geometry.boundingBox!.max.x;
    const bacButtons: Button[] = [];
    panel.traverse((o) => o instanceof Button && /^\d\.\d\d$/.test((o as unknown as { label: string }).label) && bacButtons.push(o));
    expect(bacButtons).toHaveLength(BAC_OPTIONS.length);
    for (const b of bacButtons) {
      b.geometry.computeBoundingBox();
      expect(Math.abs(b.position.x) + b.geometry.boundingBox!.max.x).toBeLessThanOrEqual(halfPanel);
    }
  });
});

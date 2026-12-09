import { Object3D } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createUi } from '../src/ui/ui';
import { Button } from '../src/ui/button';
import { CanvasPlane, Panel } from '../src/ui/panel';

beforeAll(() => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => g }) });
});

describe('ui', () => {
  it('reports text shown for show and message, not for subtitles or after clear', () => {
    const ui = createUi(new Object3D());
    expect(ui.isTextShown()).toBe(false);
    ui.subtitle('hi');
    expect(ui.isTextShown()).toBe(false);
    ui.message('x');
    expect(ui.isTextShown()).toBe(true);
    ui.clear();
    expect(ui.isTextShown()).toBe(false);
    ui.show(new Panel(1, 1, ['a']));
    expect(ui.isTextShown()).toBe(true);
  });

  it('head-locks menus and draws them over the scene, under the subtitle', () => {
    const camera = new Object3D();
    const ui = createUi(camera);
    const root = new Panel(1, 1, ['a']);
    root.add(new Button('b', 0.5, 0.1, () => {}));
    ui.show(root);
    let ancestor: Object3D | null = root;
    while (ancestor && ancestor !== camera) ancestor = ancestor.parent;
    expect(ancestor).toBe(camera);
    const planes: CanvasPlane[] = [];
    root.traverse((o) => o instanceof CanvasPlane && planes.push(o));
    expect(planes).toHaveLength(2);
    for (const p of planes) {
      expect(p.material.depthTest).toBe(false);
      expect(p.renderOrder).toBeGreaterThan(0);
    }
    ui.subtitle('hi');
    const subtitle = camera.children.find((c): c is Panel => c instanceof Panel)!;
    expect(subtitle.renderOrder).toBeGreaterThan(planes[0]!.renderOrder);
  });
});

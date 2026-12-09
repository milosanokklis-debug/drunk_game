import { Group, Raycaster, type Object3D } from 'three';
import { SUBTITLE_DISTANCE_M, SUBTITLE_RENDER_ORDER, SUBTITLE_Y_M, UI_DISTANCE_M } from '../config/tuning';
import type { Ui } from '../core/context';
import type { Input } from '../core/input';
import { Button } from './button';
import { CanvasPlane, Panel } from './panel';

/** Menus and subtitles are fixed on the camera and draw over the scene; subtitles draw over menus. */
export function createUi(camera: Object3D): Ui & { update(input: Input): void; isTextShown(): boolean } {
  const holder = new Group();
  holder.position.set(0, 0, -UI_DISTANCE_M);
  camera.add(holder);

  const subtitle = new Panel(1.4, 0.18);
  subtitle.position.set(0, SUBTITLE_Y_M, -SUBTITLE_DISTANCE_M);
  subtitle.renderOrder = SUBTITLE_RENDER_ORDER;
  subtitle.visible = false;
  camera.add(subtitle);

  let buttons: Button[] = [];
  let hovered: Button | null = null;
  const raycaster = new Raycaster();

  const ui = {
    show(root: Object3D) {
      ui.clear();
      holder.add(root);
      root.traverse((o) => {
        if (o instanceof Button) buttons.push(o);
      });
    },
    message(text: string) {
      ui.show(new Panel(1.2, 0.3, [text]));
    },
    subtitle(text: string | null) {
      subtitle.visible = text !== null;
      if (text !== null) subtitle.setLines([text]);
    },
    isTextShown: () => holder.children.length > 0,
    clear() {
      for (const child of [...holder.children]) {
        holder.remove(child);
        child.traverse((o) => {
          if (o instanceof CanvasPlane) {
            o.geometry.dispose();
            o.material.map?.dispose();
            o.material.dispose();
          }
        });
      }
      buttons = [];
      hovered = null;
    },
    update(input: Input) {
      const ray = input.pointer();
      let hit: Button | null = null;
      if (ray && buttons.length > 0) {
        raycaster.set(ray.origin, ray.direction);
        const first = raycaster.intersectObjects(buttons, false)[0];
        hit = first ? (first.object as Button) : null;
      }
      if (hit !== hovered) {
        hovered?.setHovered(false);
        hit?.setHovered(true);
        hovered = hit;
      }
      if (input.consumeSelect() && hovered) hovered.press();
    },
  };
  return ui;
}

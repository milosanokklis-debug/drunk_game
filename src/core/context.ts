import type { Group, Object3D, Scene, WebGLRenderer } from 'three';
import type { BacEffects } from './bac';
import type { Input } from './input';
import type { Phase } from './phases';
import type { RunState } from './run';
import type { Voice } from './voice';

/** World-space UI on the rig. `show` replaces what is shown and makes its Buttons selectable. */
export interface Ui {
  show(root: Object3D): void;
  message(text: string): void;
  subtitle(text: string | null): void;
  clear(): void;
}

export interface GameContext {
  renderer: WebGLRenderer;
  scene: Scene;
  /** Everything BAC effects may move; never the camera. */
  worldRoot: Group;
  /** The player: camera, HUD, menus and subtitles are its children. */
  rig: Group;
  input: Input;
  bac: BacEffects;
  voice: Voice;
  /** Police siren loop; absent where there is no audio. */
  siren?: { start(): void; stop(): void };
  /** Door slam sound; absent where there is no audio. */
  doorSlam?(): void;
  run: RunState;
  ui: Ui;
  goTo(phase: Phase): void;
}

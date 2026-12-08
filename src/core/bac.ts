import type { Input } from './input';

export interface BacEffects {
  setLevel(bac: number): void;
  /** 0 .. 1, already scaled by the comfort setting. */
  intensity(): number;
  /** Moves worldRoot (never the camera); `dt` in seconds. */
  update(dt: number, input: Input): void;
}

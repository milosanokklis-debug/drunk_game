import { Euler, Fog, Quaternion, Vector3, type Group, type Scene } from 'three';
import { intensityFor, type BacEffects } from '../core/bac';
import type { Input } from '../core/input';
import { blackoutOpacity, createBlackoutState, fogRange, followAngle, headLag, spinYaw, swayPitch, swayRoll, vignetteOpacity } from './math';

export interface BacEffectsParts {
  scene: Scene;
  worldRoot: Group;
  /** Anything with an opacity, e.g. the vignette material. */
  vignette: { opacity: number };
  blackout: { opacity: number };
  comfortScale: () => number;
}

const HEAD_EULER = new Euler(0, 0, 0, 'YXZ');

/** Sways, spins and lags worldRoot about the head, tightens fog, fades in the vignette and blacks out. Never touches the camera. */
export function createBacEffects({ scene, worldRoot, vignette, blackout, comfortScale }: BacEffectsParts): BacEffects {
  let level = 0;
  const blackoutState = createBlackoutState();
  let timeS = 0;
  let laggedYaw = 0;
  let laggedPitch = 0;
  const intensity = () => intensityFor(level, comfortScale());
  const rotation = new Quaternion();
  const euler = new Euler(0, 0, 0, 'YXZ');
  const pivot = new Vector3();

  return {
    setLevel(bac) {
      level = bac;
    },
    intensity,
    update(dt, input: Input) {
      const i = intensity();
      const head = input.headPose();
      HEAD_EULER.setFromQuaternion(head.quaternion);
      if (i === 0) {
        laggedYaw = HEAD_EULER.y;
        laggedPitch = HEAD_EULER.x;
      } else {
        timeS += dt;
        laggedYaw = followAngle(laggedYaw, HEAD_EULER.y, dt);
        laggedPitch = followAngle(laggedPitch, HEAD_EULER.x, dt);
      }
      euler.set(
        swayPitch(timeS, i) + headLag(laggedPitch, HEAD_EULER.x, i),
        spinYaw(timeS, i) + headLag(laggedYaw, HEAD_EULER.y, i),
        swayRoll(timeS, i),
      );
      worldRoot.quaternion.copy(rotation.setFromEuler(euler));
      pivot.copy(head.position);
      worldRoot.position.copy(pivot).sub(pivot.applyQuaternion(rotation));

      if (scene.fog instanceof Fog) {
        const { near, far } = fogRange(i);
        scene.fog.near = near;
        scene.fog.far = far;
      }
      vignette.opacity = vignetteOpacity(i);
      blackout.opacity = blackoutOpacity(blackoutState, dt, level, comfortScale(), Math.random);
    },
  };
}

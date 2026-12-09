import { Euler, Fog, Quaternion, Vector3, type Group, type Scene } from 'three';
import { intensityFor, type BacEffects } from '../core/bac';
import type { Input } from '../core/input';
import { BLUR_MAX_PX, HAZE_FOG_FAR_M, HAZE_FOG_NEAR_M, HAZE_MAX_OPACITY } from '../config/tuning';
import { blackoutOpacity, blurAmount, createBlackoutState, fogRange, followAngle, headLag, spinRoll, spinYaw, swayPitch, swayRoll, vignetteOpacity } from './math';

export interface BacEffectsParts {
  scene: Scene;
  worldRoot: Group;
  /** Anything with an opacity, e.g. the vignette material. */
  vignette: { opacity: number };
  blackout: { opacity: number };
  /** Grey haze over the view: the headset's stand-in for blur. */
  haze: { opacity: number };
  /** True in WebXR, where a CSS filter on the canvas does nothing. */
  isPresenting: () => boolean;
  /** Desktop blur of the canvas in px; 0 clears it. */
  setBlur: (px: number) => void;
  comfortScale: () => number;
}

const HEAD_EULER = new Euler(0, 0, 0, 'YXZ');

/** Sways, spins and lags worldRoot about the head, tightens fog, fades in the vignette, blurs (haze in the headset) and blacks out. Never touches the camera. */
export function createBacEffects({ scene, worldRoot, vignette, blackout, haze, isPresenting, setBlur, comfortScale }: BacEffectsParts): BacEffects {
  let level = 0;
  let blurEnabled = true;
  let blackoutEnabled = true;
  let motionEnabled = true;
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
    setBlurEnabled(enabled) {
      blurEnabled = enabled;
    },
    setMotionEnabled(enabled) {
      motionEnabled = enabled;
    },
    setBlackoutEnabled(enabled) {
      blackoutEnabled = enabled;
    },
    update(dt, input: Input) {
      const i = intensity();
      const m = motionEnabled ? i : 0;
      const head = input.headPose();
      HEAD_EULER.setFromQuaternion(head.quaternion);
      if (m === 0) {
        laggedYaw = HEAD_EULER.y;
        laggedPitch = HEAD_EULER.x;
      } else {
        timeS += dt;
        laggedYaw = followAngle(laggedYaw, HEAD_EULER.y, dt);
        laggedPitch = followAngle(laggedPitch, HEAD_EULER.x, dt);
      }
      euler.set(
        swayPitch(timeS, m) + headLag(laggedPitch, HEAD_EULER.x, m),
        spinYaw(timeS, m) + headLag(laggedYaw, HEAD_EULER.y, m),
        swayRoll(timeS, m) + spinRoll(timeS, m),
      );
      worldRoot.quaternion.copy(rotation.setFromEuler(euler));
      pivot.copy(head.position);
      worldRoot.position.copy(pivot).sub(pivot.applyQuaternion(rotation));

      const blur = blurEnabled ? blurAmount(level, timeS, comfortScale()) : 0;
      const headset = isPresenting();
      setBlur(headset ? 0 : blur * BLUR_MAX_PX);
      haze.opacity = headset ? blur * HAZE_MAX_OPACITY : 0;
      if (scene.fog instanceof Fog) {
        const { near, far } = fogRange(i);
        const closeIn = headset ? blur : 0;
        scene.fog.near = near + (HAZE_FOG_NEAR_M - near) * closeIn;
        scene.fog.far = far + (HAZE_FOG_FAR_M - far) * closeIn;
      }
      vignette.opacity = vignetteOpacity(i);
      if (blackoutEnabled) {
        blackout.opacity = blackoutOpacity(blackoutState, dt, level, comfortScale(), Math.random);
      } else {
        blackoutState.waitS = blackoutState.inS = null;
        blackout.opacity = 0;
      }
    },
  };
}

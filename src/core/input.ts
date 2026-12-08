import {
  Euler,
  Quaternion,
  Ray,
  Raycaster,
  Vector2,
  Vector3,
  type Camera,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { MAX_PITCH_RAD, MOUSE_SENSITIVITY, XR_STICK_DEADZONE } from '../config/tuning';

export interface HeadPose {
  position: Vector3;
  quaternion: Quaternion;
}

export interface Input {
  /** World-space head pose. */
  headPose(): HeadPose;
  /** World-space unit vector the head looks along. */
  headForward(): Vector3;
  /** -1 (left) .. 1 (right). */
  steer(): number;
  /** 0 .. 1. */
  brake(): number;
  /** World-space pointing ray for UI hover, or null when there is none. */
  pointer(): Ray | null;
  /** True once per select press (click or trigger); reading it consumes it. */
  consumeSelect(): boolean;
}

function headPoseOf(camera: Camera): HeadPose {
  const position = new Vector3();
  const quaternion = new Quaternion();
  camera.getWorldPosition(position);
  camera.getWorldQuaternion(quaternion);
  return { position, quaternion };
}

function forwardOf(camera: Camera): Vector3 {
  return camera.getWorldDirection(new Vector3());
}

/** Mouse-look (pointer lock), A/D or arrows steer, Space brakes, click selects. */
export function createDesktopInput(camera: PerspectiveCamera, dom: HTMLElement): Input {
  const keys = new Set<string>();
  const mouse = new Vector2();
  let hasMouse = false;
  let selectRay: Ray | null = null;
  let yaw = 0;
  let pitch = 0;
  const euler = new Euler(0, 0, 0, 'YXZ');

  window.addEventListener('keydown', (e) => keys.add(e.code));
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  const setMouse = (e: MouseEvent) => {
    const rect = dom.getBoundingClientRect();
    mouse.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    hasMouse = true;
  };
  const raycaster = new Raycaster();
  const currentRay = () => {
    if (document.pointerLockElement === dom) raycaster.setFromCamera(new Vector2(0, 0), camera);
    else if (hasMouse) raycaster.setFromCamera(mouse, camera);
    else return null;
    return raycaster.ray.clone();
  };

  dom.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === dom) {
      yaw -= e.movementX * MOUSE_SENSITIVITY;
      pitch = Math.min(MAX_PITCH_RAD, Math.max(-MAX_PITCH_RAD, pitch - e.movementY * MOUSE_SENSITIVITY));
      camera.quaternion.setFromEuler(euler.set(pitch, yaw, 0));
    } else {
      setMouse(e);
    }
  });
  dom.addEventListener('click', (e) => {
    if (document.pointerLockElement !== dom) setMouse(e);
    selectRay = currentRay();
    if (document.pointerLockElement === dom) return;
    Promise.resolve(dom.requestPointerLock()).catch((error: unknown) =>
      console.warn('pointer lock refused; selecting with the mouse cursor', error),
    );
  });

  const held = (...codes: string[]) => codes.some((c) => keys.has(c));

  return {
    headPose: () => headPoseOf(camera),
    headForward: () => forwardOf(camera),
    steer: () => (held('KeyD', 'ArrowRight') ? 1 : 0) - (held('KeyA', 'ArrowLeft') ? 1 : 0),
    brake: () => (held('Space') ? 1 : 0),
    pointer: () => selectRay?.clone() ?? currentRay(),
    consumeSelect() {
      const was = selectRay !== null;
      selectRay = null;
      return was;
    },
  };
}

/** Head pose from the camera three syncs to the headset under the rig, controller-ray select, left thumbstick steer, trigger or grip brake. */
export function createXrInput(renderer: WebGLRenderer, camera: PerspectiveCamera): Input {
  const controllers = [renderer.xr.getController(0), renderer.xr.getController(1)];
  let active = controllers[1] ?? controllers[0];
  let selected = false;
  for (const controller of controllers) {
    controller.addEventListener('selectstart', () => {
      active = controller;
      selected = true;
    });
  }

  const gamepads = () => {
    const session = renderer.xr.getSession();
    return session ? Array.from(session.inputSources) : [];
  };
  const left = () => gamepads().find((s) => s.handedness === 'left')?.gamepad;

  return {
    headPose: () => headPoseOf(camera),
    headForward: () => forwardOf(camera),
    steer() {
      const x = left()?.axes[2] ?? 0;
      return Math.abs(x) < XR_STICK_DEADZONE ? 0 : x;
    },
    brake() {
      let value = 0;
      for (const source of gamepads()) {
        const buttons = source.gamepad?.buttons ?? [];
        value = Math.max(value, buttons[0]?.value ?? 0, buttons[1]?.value ?? 0);
      }
      return value;
    },
    pointer() {
      if (!active) return null;
      const origin = new Vector3().setFromMatrixPosition(active.matrixWorld);
      const direction = new Vector3(0, 0, -1).transformDirection(active.matrixWorld);
      return new Ray(origin, direction);
    },
    consumeSelect() {
      const was = selected;
      selected = false;
      return was;
    },
  };
}

/** Uses the XR input while an immersive session runs, the desktop input otherwise. */
export function createInput(renderer: WebGLRenderer, camera: PerspectiveCamera): Input {
  const desktop = createDesktopInput(camera, renderer.domElement);
  const xr = createXrInput(renderer, camera);
  const pick = () => (renderer.xr.isPresenting ? xr : desktop);
  return {
    headPose: () => pick().headPose(),
    headForward: () => pick().headForward(),
    steer: () => pick().steer(),
    brake: () => pick().brake(),
    pointer: () => pick().pointer(),
    consumeSelect: () => pick().consumeSelect(),
  };
}

import { describe, expect, it, vi } from 'vitest';
import { Fog, Group, PerspectiveCamera, Quaternion, Scene } from 'three';
import { FOG_FAR_M, FOG_NEAR_M } from '../src/config/tuning';
import { createPlaceholderBac, intensityFor } from '../src/core/bac';
import type { Input } from '../src/core/input';
import { createBacEffects } from '../src/effects/bacEffects';

describe('intensityFor (step 4)', () => {
  it('scales BAC to 0..1 against the max BAC and the comfort scale', () => {
    expect(intensityFor(0, 1)).toBe(0);
    expect(intensityFor(0.15, 1)).toBeCloseTo(0.5);
    expect(intensityFor(0.3, 1)).toBe(1);
    expect(intensityFor(0.4, 1)).toBe(1);
    expect(intensityFor(0.3, 0.5)).toBeCloseTo(0.5);
  });
});

describe('placeholder BacEffects (step 4)', () => {
  it('stores the level and reports intensity with the current comfort scale', () => {
    let comfort = 1;
    const bac = createPlaceholderBac(() => comfort);
    expect(bac.intensity()).toBe(0);
    bac.setLevel(0.15);
    expect(bac.intensity()).toBeCloseTo(0.5);
    comfort = 0.5;
    expect(bac.intensity()).toBeCloseTo(0.25);
  });
});

describe('real BacEffects (step 3)', () => {
  const setup = (comfort = 1, presenting = false) => {
    const scene = new Scene();
    scene.fog = new Fog('#000', FOG_NEAR_M, FOG_FAR_M);
    const worldRoot = new Group();
    const vignette = { opacity: 0 };
    const blackout = { opacity: 0 };
    const haze = { opacity: 0 };
    const setBlur = vi.fn<(px: number) => void>();
    const bac = createBacEffects({
      scene,
      worldRoot,
      vignette,
      blackout,
      haze,
      isPresenting: () => presenting,
      setBlur,
      comfortScale: () => comfort,
    });
    const camera = new PerspectiveCamera();
    camera.position.set(0, 1.2, 0);
    const input = { headPose: () => ({ position: camera.position.clone(), quaternion: camera.quaternion.clone() }) } as Input;
    const run = (seconds: number) => {
      for (let t = 0; t < seconds; t += 0.016) {
        camera.rotation.y = Math.sin(t * 3);
        camera.updateMatrixWorld();
        bac.update(0.016, input);
      }
    };
    return { scene, worldRoot, vignette, blackout, haze, setBlur, bac, camera, run };
  };
  const angle = (g: Group) => 2 * Math.acos(Math.min(1, Math.abs(g.quaternion.w)));

  it('leaves worldRoot at identity and fog at default at BAC 0', () => {
    const { scene, worldRoot, vignette, bac, run } = setup();
    bac.setLevel(0);
    run(1);
    expect(worldRoot.position.length()).toBe(0);
    expect(angle(worldRoot)).toBe(0);
    expect(scene.fog).toMatchObject({ near: FOG_NEAR_M, far: FOG_FAR_M });
    expect(vignette.opacity).toBe(0);
  });

  it('moves worldRoot and tightens fog at BAC 0.2, less when comfort is halved', () => {
    const full = setup();
    full.bac.setLevel(0.2);
    full.run(2);
    const half = setup(0.5);
    half.bac.setLevel(0.2);
    half.run(2);
    expect(angle(full.worldRoot)).toBeGreaterThan(0);
    expect(angle(half.worldRoot)).toBeLessThan(angle(full.worldRoot));
    expect((full.scene.fog as Fog).far).toBeLessThan(FOG_FAR_M);
    expect(full.vignette.opacity).toBeGreaterThan(half.vignette.opacity);
  });

  it('rotates about the head: the head point stays put', () => {
    const { worldRoot, bac, camera, run } = setup();
    bac.setLevel(0.2);
    run(2);
    const p = camera.position.clone().applyMatrix4(worldRoot.matrix.clone().compose(worldRoot.position, worldRoot.quaternion, worldRoot.scale));
    expect(p.distanceTo(camera.position)).toBeLessThan(1e-6);
  });

  it('never moves the camera', () => {
    const { camera, bac, run } = setup();
    bac.setLevel(0.2);
    run(1);
    expect(camera.position.toArray()).toEqual([0, 1.2, 0]);
  });

  it('blacks out at BAC 0.30 within 16 s, never at BAC 0.12', () => {
    const drunk = setup();
    drunk.bac.setLevel(0.3);
    let max = 0;
    for (let k = 0; k < 160 && max < 1; k++) {
      drunk.run(0.1);
      max = Math.max(max, drunk.blackout.opacity);
    }
    expect(max).toBeGreaterThan(0);

    const tipsy = setup();
    tipsy.bac.setLevel(0.12);
    for (let k = 0; k < 160; k++) {
      tipsy.run(0.1);
      expect(tipsy.blackout.opacity).toBe(0);
    }
  });

  it('never blacks out while blackout is disabled, even at BAC 0.30', () => {
    const { bac, run, blackout } = setup();
    bac.setLevel(0.3);
    bac.setBlackoutEnabled(false);
    for (let k = 0; k < 400; k++) {
      run(0.1);
      expect(blackout.opacity).toBe(0);
    }
  });

  it('blurs the canvas on desktop at BAC 0.30, with no haze', () => {
    const { bac, run, setBlur, haze } = setup();
    bac.setLevel(0.3);
    run(1);
    expect(setBlur.mock.lastCall![0]).toBeGreaterThan(0);
    expect(haze.opacity).toBe(0);
  });

  it('hazes and closes the fog in the headset at BAC 0.30, with no CSS blur', () => {
    const desktop = setup();
    const headset = setup(1, true);
    for (const s of [desktop, headset]) {
      s.bac.setLevel(0.3);
      s.run(1);
    }
    expect(headset.setBlur.mock.lastCall![0]).toBe(0);
    expect(headset.haze.opacity).toBeGreaterThan(0);
    expect((headset.scene.fog as Fog).far).toBeLessThan((desktop.scene.fog as Fog).far);
  });

  it('keeps the headset haze through the old clear stretch at BAC 0.16', () => {
    const { bac, run, haze } = setup(1, true);
    bac.setLevel(0.16);
    run(6);
    expect(haze.opacity).toBeGreaterThan(0);
  });

  it('clears blur and haze at BAC 0', () => {
    const { bac, run, setBlur, haze } = setup(1, true);
    bac.setLevel(0);
    run(0.5);
    expect(setBlur.mock.lastCall![0]).toBe(0);
    expect(haze.opacity).toBe(0);
  });

  it('world does not sway or spin while motion is disabled', () => {
    const { bac, worldRoot, setBlur, run } = setup();
    bac.setLevel(0.3);
    bac.setMotionEnabled(false);
    bac.setBlurEnabled(false);
    run(3);
    expect(worldRoot.quaternion.angleTo(new Quaternion())).toBe(0);
    expect(setBlur).toHaveBeenLastCalledWith(0);
    bac.setMotionEnabled(true);
    run(3);
    expect(worldRoot.quaternion.angleTo(new Quaternion())).toBeGreaterThan(0);
  });

  it('blur shows only while enabled', () => {
    const { bac, setBlur, haze, run } = setup(1, true);
    bac.setLevel(0.3);
    bac.setBlurEnabled(false);
    run(3);
    expect(setBlur).toHaveBeenLastCalledWith(0);
    expect(haze.opacity).toBe(0);
    bac.setBlurEnabled(true);
    run(1);
    expect(haze.opacity).toBeGreaterThan(0);
  });

  it('desktop blur reaches above 0 at the pulse peak when enabled', () => {
    const { bac, setBlur, run } = setup();
    bac.setLevel(0.3);
    bac.setBlurEnabled(true);
    run(3);
    expect(Math.max(...setBlur.mock.calls.map(([px]) => px))).toBeGreaterThan(0);
  });
});

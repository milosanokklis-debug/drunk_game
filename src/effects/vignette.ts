import { Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, type BufferGeometry, type Object3D } from 'three';
import {
  COLORS,
  LENS_PLANE_DISTANCE_M,
  LENS_PLANE_SIZE_M,
  VIGNETTE_DISTANCE_M,
  VIGNETTE_INNER_M,
  VIGNETTE_OUTER_M,
} from '../config/tuning';

function addLensOverlay(camera: Object3D, geometry: BufferGeometry, color: string, distanceM: number, renderOrder: number): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ color, transparent: true, opacity: 0, depthTest: false, fog: false });
  const mesh = new Mesh(geometry, material);
  mesh.position.z = -distanceM;
  mesh.renderOrder = renderOrder;
  mesh.frustumCulled = false;
  camera.add(mesh);
  return material;
}

/** A black ring just in front of the lens; returns its material so BacEffects can set the opacity. */
export function addVignette(camera: Object3D): MeshBasicMaterial {
  return addLensOverlay(camera, new RingGeometry(VIGNETTE_INNER_M, VIGNETTE_OUTER_M, 48), '#000', VIGNETTE_DISTANCE_M, 999);
}

/** A black plane over the whole view, drawn above the vignette, for blackouts. */
export function addBlackout(camera: Object3D): MeshBasicMaterial {
  return addLensOverlay(camera, new PlaneGeometry(LENS_PLANE_SIZE_M, LENS_PLANE_SIZE_M), '#000', LENS_PLANE_DISTANCE_M, 1001);
}

/** A light grey plane over the whole view, between the vignette and the blackout: the headset's blur. */
export function addHaze(camera: Object3D): MeshBasicMaterial {
  return addLensOverlay(camera, new PlaneGeometry(LENS_PLANE_SIZE_M, LENS_PLANE_SIZE_M), COLORS.haze, LENS_PLANE_DISTANCE_M, 1000);
}


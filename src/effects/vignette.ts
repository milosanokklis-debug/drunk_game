import { Mesh, MeshBasicMaterial, RingGeometry, type Object3D } from 'three';
import { VIGNETTE_DISTANCE_M, VIGNETTE_INNER_M, VIGNETTE_OUTER_M } from '../config/tuning';

/** A black ring just in front of the lens; returns its material so BacEffects can set the opacity. */
export function addVignette(camera: Object3D): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, depthTest: false, fog: false });
  const ring = new Mesh(new RingGeometry(VIGNETTE_INNER_M, VIGNETTE_OUTER_M, 48), material);
  ring.position.z = -VIGNETTE_DISTANCE_M;
  ring.renderOrder = 999;
  ring.frustumCulled = false;
  camera.add(ring);
  return material;
}

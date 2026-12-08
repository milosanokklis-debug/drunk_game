import { Mesh, MeshBasicMaterial, MeshLambertMaterial, type Object3D } from 'three';
import { expect } from 'vitest';

/** Quest 2 budget: no shadows, only Lambert or Basic materials. */
export function expectQuestBudget(root: Object3D): void {
  let meshes = 0;
  root.traverse((o) => {
    expect(o.castShadow || o.receiveShadow).toBe(false);
    if (!(o instanceof Mesh)) return;
    meshes++;
    for (const m of [o.material].flat()) expect(m instanceof MeshLambertMaterial || m instanceof MeshBasicMaterial).toBe(true);
  });
  expect(meshes).toBeGreaterThan(0);
}

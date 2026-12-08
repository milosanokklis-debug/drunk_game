import { BoxGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Material } from 'three';

const unitBox = new BoxGeometry(1, 1, 1);
const lamberts = new Map<string, MeshLambertMaterial>();
const basics = new Map<string, MeshBasicMaterial>();

/** Shared Lambert material per colour; never mutate it. */
export function lambert(color: string): MeshLambertMaterial {
  let material = lamberts.get(color);
  if (!material) lamberts.set(color, (material = new MeshLambertMaterial({ color })));
  return material;
}

/** Shared unlit material per colour (lamps, glass at night); never mutate it. */
export function basic(color: string): MeshBasicMaterial {
  let material = basics.get(color);
  if (!material) basics.set(color, (material = new MeshBasicMaterial({ color })));
  return material;
}

/** A w x h x d box resting its centre at (x, y, z), sharing one unit geometry. */
export function block(w: number, h: number, d: number, material: Material, x = 0, y = 0, z = 0): Mesh {
  const mesh = new Mesh(unitBox, material);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  return mesh;
}

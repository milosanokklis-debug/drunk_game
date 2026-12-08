import { Group, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry } from 'three';
import { COLORS } from '../config/tuning';
import { basic, block, lambert } from './blocks';

export interface CopNodes {
  /** Shoulder pivots: rotate `.rotation.x` to raise the arm forward. */
  leftArm: Group;
  rightArm: Group;
  /** Tip of the right green glove's index finger. */
  fingertip: Object3D;
  /** Held in the left hand. */
  clipboard: Group;
  /** Plane on the clipboard with its own material, ready for a canvas texture. */
  page: Mesh<PlaneGeometry, MeshBasicMaterial>;
}

const pageGeometry = new PlaneGeometry(0.21, 0.28);

function arm(x: number): Group {
  const pivot = new Group();
  pivot.position.set(x, 1.48, 0);
  const glove = block(0.17, 0.17, 0.17, lambert(COLORS.glove), 0, -0.68, 0);
  glove.name = 'glove';
  pivot.add(block(0.16, 0.6, 0.16, lambert(COLORS.uniform), 0, -0.3, 0), glove);
  return pivot;
}

/** Blocky cop, 1.85 m, feet at the origin, facing -z. */
export function createCop(): { group: Group; nodes: CopNodes } {
  const uniform = lambert(COLORS.uniform);
  const skin = lambert(COLORS.skin);
  const group = new Group();
  group.add(
    block(0.22, 0.85, 0.25, uniform, -0.13, 0.425, 0),
    block(0.22, 0.85, 0.25, uniform, 0.13, 0.425, 0),
    block(0.56, 0.65, 0.3, uniform, 0, 1.2, 0),
    block(0.58, 0.08, 0.32, lambert(COLORS.tyre), 0, 0.9, 0),
    block(0.08, 0.1, 0.02, basic(COLORS.badge), -0.14, 1.36, -0.16),
    block(0.3, 0.32, 0.3, skin, 0, 1.7, 0),
    block(0.42, 0.04, 0.42, uniform, 0, 1.87, -0.03),
    block(0.32, 0.12, 0.32, uniform, 0, 1.94, 0),
  );

  const rightArm = arm(0.36);
  const fingertip = new Object3D();
  fingertip.position.set(0.04, -0.9, 0);
  rightArm.add(block(0.05, 0.14, 0.05, lambert(COLORS.glove), 0.04, -0.83, 0), fingertip);

  const leftArm = arm(-0.36);
  leftArm.rotation.x = 0.7;
  const clipboard = new Group();
  clipboard.position.set(0, -0.7, -0.12);
  clipboard.rotation.x = -0.7;
  const page = new Mesh(pageGeometry, new MeshBasicMaterial({ color: COLORS.page }));
  page.rotation.x = -Math.PI / 2;
  page.position.y = 0.012;
  clipboard.add(block(0.25, 0.02, 0.33, lambert(COLORS.clipboard)), page);
  leftArm.add(clipboard);

  group.add(leftArm, rightArm);
  return { group, nodes: { leftArm, rightArm, fingertip, clipboard, page } };
}

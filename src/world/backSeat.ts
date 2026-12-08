import { Group } from 'three';
import { COLORS } from '../config/tuning';
import { basic, block, lambert } from './blocks';

const CAGE_BARS = 7;

/** Cop car back seat: bench, floor, doors, roof, and a barred cage in front (-z); origin on the floor centre. */
export function createBackSeat(): Group {
  const seat = lambert(COLORS.seat);
  const cage = lambert(COLORS.cage);
  const group = new Group();
  group.add(
    block(1.4, 0.2, 0.55, seat, 0, 0.45, 0),
    block(1.4, 0.65, 0.15, seat, 0, 0.85, 0.32),
    block(1.6, 0.05, 1.6, lambert(COLORS.dash), 0, 0.02, -0.2),
    block(0.05, 0.6, 1.6, lambert(COLORS.copPaint), -0.78, 0.6, -0.2),
    block(0.05, 0.6, 1.6, lambert(COLORS.copPaint), 0.78, 0.6, -0.2),
    block(0.05, 0.45, 1.4, basic(COLORS.window), -0.78, 1.12, -0.2),
    block(0.05, 0.45, 1.4, basic(COLORS.window), 0.78, 1.12, -0.2),
    block(1.6, 0.05, 1.6, lambert(COLORS.copPaint), 0, 1.37, -0.2),
    block(1.5, 0.05, 0.05, cage, 0, 0.6, -0.55),
    block(1.5, 0.05, 0.05, cage, 0, 1.33, -0.55),
  );
  for (let i = 0; i < CAGE_BARS; i++) {
    const bar = block(0.03, 0.75, 0.03, cage, -0.7 + (1.4 * i) / (CAGE_BARS - 1), 0.97, -0.55);
    bar.name = 'cageBar';
    group.add(bar);
  }
  return group;
}

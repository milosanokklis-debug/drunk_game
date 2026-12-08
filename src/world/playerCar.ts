import { Group } from 'three';
import { COLORS, DRIVER_EYE } from '../config/tuning';
import { basic, block, lambert } from './blocks';

/** Body, cabin, wheels and lamps of a 1.8 x 4.4 m car; origin on the ground at its centre, forward -z. */
export function createCarShell(paint: string): Group {
  const body = lambert(paint);
  const glass = basic(COLORS.window);
  const tyre = lambert(COLORS.tyre);
  const car = new Group();
  car.add(
    block(1.8, 0.5, 4.4, body, 0, 0.6, 0),
    block(1.6, 0.55, 2.1, glass, 0, 1.12, 0.3),
    block(1.62, 0.08, 1.9, body, 0, 1.43, 0.35),
  );
  for (const x of [-0.85, 0.85]) {
    for (const z of [-1.35, 1.35]) car.add(block(0.3, 0.6, 0.6, tyre, x, 0.3, z));
    car.add(block(0.35, 0.15, 0.05, basic(COLORS.headlight), x * 0.8, 0.7, -2.21));
    car.add(block(0.35, 0.12, 0.05, basic(COLORS.taillight), x * 0.8, 0.72, 2.21));
  }
  return car;
}

/** Player car: `exterior` for third-person views, `cockpit` (dash, hood, `steeringWheel`) in the same car-local frame. */
export function createPlayerCar(): { exterior: Group; cockpit: Group } {
  const exterior = createCarShell(COLORS.playerPaint);

  const cockpit = new Group();
  const dash = block(1.7, 0.25, 0.45, lambert(COLORS.dash), 0, 0.85, DRIVER_EYE.z - 0.75);
  dash.name = 'dash';
  const hood = block(1.8, 0.08, 1.7, lambert(COLORS.playerPaint), 0, 0.82, -1.35);
  hood.name = 'hood';
  const column = new Group();
  column.position.set(DRIVER_EYE.x, 0.98, DRIVER_EYE.z - 0.5);
  column.rotation.x = -0.35;
  const steeringWheel = new Group();
  steeringWheel.name = 'steeringWheel';
  const rim = lambert(COLORS.tyre);
  steeringWheel.add(
    block(0.36, 0.04, 0.04, rim, 0, 0.16, 0),
    block(0.36, 0.04, 0.04, rim, 0, -0.16, 0),
    block(0.04, 0.36, 0.04, rim, 0.16, 0, 0),
    block(0.04, 0.36, 0.04, rim, -0.16, 0, 0),
    block(0.3, 0.04, 0.03, rim, 0, 0, 0),
    block(0.1, 0.1, 0.06, lambert(COLORS.dash), 0, 0, 0.02),
  );
  column.add(steeringWheel);
  const paint = lambert(COLORS.playerPaint);
  cockpit.add(
    dash,
    hood,
    column,
    block(0.08, 0.6, 0.08, paint, -0.82, 1.15, DRIVER_EYE.z - 0.85),
    block(0.08, 0.6, 0.08, paint, 0.82, 1.15, DRIVER_EYE.z - 0.85),
    block(1.7, 0.08, 0.1, paint, 0, 1.45, DRIVER_EYE.z - 0.7),
  );
  return { exterior, cockpit };
}

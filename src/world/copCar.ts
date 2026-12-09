import { Group, MeshBasicMaterial, SpotLight } from 'three';
import { COLORS, COP_FLASH_HZ, COP_HEADLIGHT_ANGLE_RAD, COP_HEADLIGHT_INTENSITY, COP_HEADLIGHT_RANGE_M } from '../config/tuning';
import { block, lambert } from './blocks';
import { createCarShell } from './playerCar';

/** Black-and-white cop car with a roof bar; `setLights(t)` alternates red and blue (no real lights); two warm headlight spots point forward. */
export function createCopCar(): { group: Group; setLights(tSeconds: number): void } {
  const group = createCarShell(COLORS.copPaint);
  const door = lambert(COLORS.copDoor);
  group.add(block(1.82, 0.3, 1.6, door, 0, 0.62, 0.2), block(0.9, 0.1, 0.3, lambert(COLORS.dash), 0, 1.52, 0.3));
  const red = new MeshBasicMaterial({ color: COLORS.red });
  const blue = new MeshBasicMaterial({ color: COLORS.blue });
  const redLight = block(0.4, 0.14, 0.28, red, -0.32, 1.62, 0.3);
  redLight.name = 'redLight';
  const blueLight = block(0.4, 0.14, 0.28, blue, 0.32, 1.62, 0.3);
  blueLight.name = 'blueLight';
  group.add(redLight, blueLight);
  for (const [name, x] of [['copHeadlightL', -0.68], ['copHeadlightR', 0.68]] as const) {
    const spot = new SpotLight(COLORS.headlight, COP_HEADLIGHT_INTENSITY, COP_HEADLIGHT_RANGE_M, COP_HEADLIGHT_ANGLE_RAD, 0.6);
    spot.name = name;
    spot.position.set(x, 0.75, -2.2);
    spot.target.position.set(x, 0.3, -12);
    group.add(spot, spot.target);
  }
  return {
    group,
    setLights(tSeconds) {
      const redOn = Math.floor(tSeconds * COP_FLASH_HZ * 2) % 2 === 0;
      red.color.set(redOn ? COLORS.red : COLORS.redOff);
      blue.color.set(redOn ? COLORS.blueOff : COLORS.blue);
    },
  };
}

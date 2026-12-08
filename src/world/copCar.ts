import { Group, MeshBasicMaterial } from 'three';
import { COLORS, COP_FLASH_HZ } from '../config/tuning';
import { block, lambert } from './blocks';
import { createCarShell } from './playerCar';

/** Black-and-white cop car with a roof bar; `setLights(t)` alternates red and blue (no real lights). */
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
  return {
    group,
    setLights(tSeconds) {
      const redOn = Math.floor(tSeconds * COP_FLASH_HZ * 2) % 2 === 0;
      red.color.set(redOn ? COLORS.red : COLORS.redOff);
      blue.color.set(redOn ? COLORS.blueOff : COLORS.blue);
    },
  };
}

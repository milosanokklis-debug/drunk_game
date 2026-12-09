import { Mesh, MeshBasicMaterial, SpotLight } from 'three';
import { describe, expect, it } from 'vitest';
import { createCopCar } from '../src/world/copCar';
import { createPlayerCar } from '../src/world/playerCar';
import { expectQuestBudget } from './questBudget';

const lightState = (group: ReturnType<typeof createCopCar>['group']) => {
  const state: string[] = [];
  group.traverse((o) => {
    if (o instanceof Mesh && o.material instanceof MeshBasicMaterial && /^(red|blue)Light$/.test(o.name))
      state.push(`${o.name}:${o.material.color.getHexString()}:${o.visible}`);
  });
  return state;
};

describe('cars (step 3)', () => {
  it('player car has an exterior and a cockpit with dash, hood and steering wheel', () => {
    const { exterior, cockpit } = createPlayerCar();
    expect(exterior.children.length).toBeGreaterThan(0);
    expect(cockpit.children.length).toBeGreaterThan(0);
    expect(cockpit.getObjectByName('steeringWheel')).toBeDefined();
    expect(cockpit.getObjectByName('dash')).toBeDefined();
    expect(cockpit.getObjectByName('hood')).toBeDefined();
    expectQuestBudget(exterior);
    expectQuestBudget(cockpit);
  });

  it('cop car stays in budget and its red/blue lights alternate', () => {
    const cop = createCopCar();
    expect(cop.group.children.length).toBeGreaterThan(0);
    expectQuestBudget(cop.group);
    cop.setLights(0);
    const a = lightState(cop.group);
    expect(a.some((s) => s.startsWith('red'))).toBe(true);
    expect(a.some((s) => s.startsWith('blue'))).toBe(true);
    cop.setLights(0.3);
    expect(lightState(cop.group)).not.toEqual(a);
  });

  it('two cop cars flash independently of shared materials', () => {
    const one = createCopCar();
    const two = createCopCar();
    two.setLights(0);
    const before = lightState(two.group);
    one.setLights(0.3);
    expect(lightState(two.group)).toEqual(before);
  });

  it('cop car has two forward-pointing headlight spots', () => {
    const { group } = createCopCar();
    for (const name of ['copHeadlightL', 'copHeadlightR']) {
      const spot = group.getObjectByName(name) as SpotLight;
      expect(spot).toBeInstanceOf(SpotLight);
      expect(spot.castShadow).toBe(false);
      expect(spot.target.position.z).toBeLessThan(spot.position.z);
    }
  });
});

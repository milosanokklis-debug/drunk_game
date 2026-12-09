import { Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { GameContext } from '../src/core/context';
import { Group } from 'three';
import { enterStop, faceCop } from '../src/world/stopWorld';
import linesJson from '../public/voice/lines.json';

beforeAll(() => {
  const g = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => g }) });
});

describe('cop facing', () => {
  it('faces the player at copFront, and the window when no target is given', () => {
    const w = enterStop({ worldRoot: new Group() } as unknown as GameContext);
    const toPlayer = new Vector3(w.copFront.x - w.copPos.x, 0, w.copFront.z - w.copPos.z).normalize();
    const forward = () => new Vector3(0, 0, -1).applyAxisAngle(new Vector3(0, 1, 0), w.stop.cop.group.rotation.y);
    faceCop(w, w.copFront);
    expect(forward().dot(toPlayer)).toBeGreaterThan(0.99);
    faceCop(w);
    expect(w.stop.cop.group.rotation.y).toBe(w.windowYaw);
  });
});

describe('voice text', () => {
  const lines: { id: string; text: string }[] = linesJson;
  it('tells the player to follow the green ball, not the glove', () => {
    const text = lines.find((l) => l.id === 'cop_finger_instr')!.text;
    expect(text).toContain('green ball');
    expect(text.replace('not the glove', '')).not.toContain('glove');
  });
  it('mentions no nose', () => {
    expect(lines.filter((l) => /nose/i.test(l.text))).toEqual([]);
  });
});

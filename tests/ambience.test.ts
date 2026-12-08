import { describe, expect, it } from 'vitest';
import { SIREN_HIGH_HZ, SIREN_LOW_HZ } from '../src/config/tuning';
import { createAmbience } from '../src/voice/ambience';

class FakeNode {
  started = false;
  stopped = false;
  disconnected = false;
  frequency = { value: 0 };
  gain = { value: 0 };
  connected: unknown[] = [];
  constructor(public kind: string, registry: FakeNode[]) { registry.push(this); }
  connect(n: unknown) { this.connected.push(n); return n; }
  disconnect() { this.disconnected = true; }
  start() { this.started = true; }
  stop() { this.stopped = true; }
  getChannelData() { return new Float32Array(8); }
}

function fakeContext() {
  const nodes: FakeNode[] = [];
  const make = (kind: string) => () => new FakeNode(kind, nodes);
  const ctx = {
    sampleRate: 4,
    destination: new FakeNode('destination', nodes),
    createBuffer: make('buffer'),
    createBufferSource: make('noise'),
    createBiquadFilter: make('filter'),
    createGain: make('gain'),
    createOscillator: make('osc'),
  };
  return { ctx: ctx as unknown as AudioContext, nodes };
}

describe('ambience', () => {
  it('startNight is idempotent', () => {
    const { ctx, nodes } = fakeContext();
    const a = createAmbience(() => ctx);
    a.startNight();
    a.startNight();
    expect(nodes.filter((n) => n.kind === 'noise' && n.started)).toHaveLength(1);
  });

  it('siren sweeps between the two tuning frequencies', () => {
    const { ctx, nodes } = fakeContext();
    createAmbience(() => ctx).startSiren();
    const [osc, lfo] = nodes.filter((n) => n.kind === 'osc') as [FakeNode, FakeNode];
    const depth = nodes.find((n) => n.kind === 'gain')!;
    expect(osc.frequency.value - depth.gain.value).toBe(SIREN_LOW_HZ);
    expect(osc.frequency.value + depth.gain.value).toBe(SIREN_HIGH_HZ);
    expect(lfo.connected).toContain(depth);
    expect(depth.connected).toContain(osc.frequency);
  });

  it('stopAll stops and disconnects everything', () => {
    const { ctx, nodes } = fakeContext();
    const a = createAmbience(() => ctx);
    a.startNight();
    a.startSiren();
    a.stopAll();
    const sources = nodes.filter((n) => n.started);
    expect(sources).toHaveLength(3);
    expect(sources.every((n) => n.stopped && n.disconnected)).toBe(true);
  });

  it('stopSiren leaves the night running and a siren can restart', () => {
    const { ctx, nodes } = fakeContext();
    const a = createAmbience(() => ctx);
    a.startNight();
    a.startSiren();
    a.stopSiren();
    expect(nodes.find((n) => n.kind === 'noise')!.stopped).toBe(false);
    a.startSiren();
    expect(nodes.filter((n) => n.kind === 'osc')).toHaveLength(4);
  });

  it('does not throw without AudioContext', () => {
    const a = createAmbience(() => null);
    a.startNight();
    a.startSiren();
    a.stopSiren();
    a.stopAll();
  });
});

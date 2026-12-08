import {
  DOOR_SLAM_S, DOOR_SLAM_VOLUME, NIGHT_LOWPASS_HZ, NIGHT_VOLUME, SIREN_HIGH_HZ, SIREN_LOW_HZ, SIREN_PERIOD_S, SIREN_VOLUME,
} from '../config/tuning';

export interface Ambience {
  startNight(): void;
  startSiren(): void;
  stopSiren(): void;
  stopAll(): void;
  doorSlam(): void;
}

type Stoppable = AudioScheduledSourceNode;
interface Running {
  sources: Stoppable[];
  nodes: AudioNode[];
}

/** Synthesized night wind and a wailing siren; no-ops when Web Audio is unavailable. */
export function createAmbience(getContext: () => AudioContext | null): Ambience {
  let night: Running | null = null;
  let siren: Running | null = null;

  const stop = (r: Running | null) => {
    r?.sources.forEach((s) => s.stop());
    r?.nodes.forEach((n) => n.disconnect());
  };

  const startNight = (ctx: AudioContext): Running => {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = NIGHT_LOWPASS_HZ;
    const gain = ctx.createGain();
    gain.gain.value = NIGHT_VOLUME;
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start();
    return { sources: [noise], nodes: [noise, filter, gain] };
  };

  const startSiren = (ctx: AudioContext): Running => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = (SIREN_LOW_HZ + SIREN_HIGH_HZ) / 2;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1 / SIREN_PERIOD_S;
    const depth = ctx.createGain();
    depth.gain.value = (SIREN_HIGH_HZ - SIREN_LOW_HZ) / 2;
    lfo.connect(depth).connect(osc.frequency);
    const gain = ctx.createGain();
    gain.gain.value = SIREN_VOLUME;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    lfo.start();
    return { sources: [osc, lfo], nodes: [osc, lfo, depth, gain] };
  };

  const stopSiren = () => {
    stop(siren);
    siren = null;
  };

  return {
    startNight() {
      const ctx = getContext();
      if (ctx && !night) night = startNight(ctx);
    },
    startSiren() {
      const ctx = getContext();
      if (ctx && !siren) siren = startSiren(ctx);
    },
    stopSiren,
    doorSlam() {
      const ctx = getContext();
      if (!ctx) return;
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * DOOR_SLAM_S), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = DOOR_SLAM_VOLUME;
      noise.connect(gain).connect(ctx.destination);
      noise.start();
    },
    stopAll() {
      stopSiren();
      stop(night);
      night = null;
    },
  };
}

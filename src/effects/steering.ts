import { STEER_LAG_MIN_TAU_S, STEER_LAG_TAU_S, STEER_OVERCORRECTION_GAIN, STEER_SUBSTEP_S } from '../config/tuning';

export interface SteerState {
  position: number;
  velocity: number;
}

export function createSteerState(): SteerState {
  return { position: 0, velocity: 0 };
}

/**
 * Drunk steering: a spring that lags the raw input and, being underdamped, overshoots it.
 * Returns -1..1; at intensity 0 it returns `rawSteer` unchanged.
 */
export function steerResponse(rawSteer: number, state: SteerState, dt: number, intensity: number): number {
  if (intensity <= 0) {
    state.position = rawSteer;
    state.velocity = 0;
    return rawSteer;
  }
  const omega = 1 / (STEER_LAG_MIN_TAU_S + STEER_LAG_TAU_S * intensity);
  const damping = 2 * (1 - STEER_OVERCORRECTION_GAIN * intensity) * omega;
  const steps = Math.max(1, Math.ceil(dt / STEER_SUBSTEP_S));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    state.velocity += (omega * omega * (rawSteer - state.position) - damping * state.velocity) * h;
    state.position += state.velocity * h;
  }
  return Math.max(-1, Math.min(1, state.position));
}

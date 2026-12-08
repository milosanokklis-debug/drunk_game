import { DEEP_LINK_BAC_MAX, DEEP_LINK_BAC_MIN } from '../config/tuning';
import { isPhase, type Phase } from './phases';

export interface DeepLink {
  phase?: Phase;
  bac?: number;
  playground?: 'effects' | 'gallery';
  desktop: boolean;
}

/** Parses `location.search`; unknown phases and non-numeric BAC values are ignored. */
export function parseDeepLink(search: string): DeepLink {
  const params = new URLSearchParams(search);
  const link: DeepLink = { desktop: params.has('desktop') };
  const phase = params.get('phase');
  if (phase === 'effects' || phase === 'gallery') link.playground = phase;
  else if (phase !== null && isPhase(phase)) link.phase = phase;
  const rawBac = params.get('bac')?.trim();
  const bac = rawBac ? Number(rawBac) : NaN;
  if (Number.isFinite(bac)) link.bac = Math.min(DEEP_LINK_BAC_MAX, Math.max(DEEP_LINK_BAC_MIN, bac));
  return link;
}

import { LINE_IDS, type LineId } from '../core/voice';

export interface ManifestEntry {
  id: LineId;
  speaker: string;
  text: string;
  file: string;
}

export type Manifest = Map<LineId, ManifestEntry>;

const isLineId = (id: unknown): id is LineId => LINE_IDS.includes(id as LineId);

/** Parses lines.json text; malformed entries are dropped, invalid JSON gives an empty map. */
export function parseManifest(json: string): Manifest {
  const manifest: Manifest = new Map();
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return manifest;
  }
  if (!Array.isArray(data)) return manifest;
  for (const item of data) {
    const e = item as Partial<Record<keyof ManifestEntry, unknown>> | null;
    if (
      e && isLineId(e.id) && typeof e.speaker === 'string' && typeof e.text === 'string' &&
      typeof e.file === 'string' && e.file !== ''
    ) {
      manifest.set(e.id, { id: e.id, speaker: e.speaker, text: e.text, file: e.file });
    }
  }
  return manifest;
}

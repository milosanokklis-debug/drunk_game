import type { Ui } from '../core/context';
import { LINE_TEXT, estimateDurationMs, type Voice } from '../core/voice';

/** Shows each line as a subtitle on the rig for its estimated duration; no audio. */
export function createPlaceholderVoice(ui: Ui): Voice {
  let latest = 0;
  return {
    async play(lineId) {
      const text = LINE_TEXT[lineId];
      const playing = ++latest;
      ui.subtitle(text);
      await new Promise((resolve) => setTimeout(resolve, estimateDurationMs(text)));
      if (playing === latest) ui.subtitle(null);
    },
  };
}

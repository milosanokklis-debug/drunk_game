import { SUBTITLE_MIN_MS, SUBTITLE_WORDS_PER_SECOND } from '../config/tuning';

export const LINE_IDS = [
  'cop_pull_over',
  'cop_license_intro',
  'cop_ask_drinking',
  'player_no_1',
  'player_no_2',
  'player_no_3',
  'player_no_4',
  'player_no_5',
  'cop_eyes_over_here',
  'cop_one_leg_instr',
  'cop_one_leg_done',
  'cop_finger_instr',
  'cop_finger_done',
  'cop_reading_instr',
  'cop_thinking',
  'cop_released',
  'cop_arrested',
] as const;

export type LineId = (typeof LINE_IDS)[number];

export const LINE_TEXT: Record<LineId, string> = {
  cop_pull_over: 'Pull over to the side of the road, please.',
  cop_license_intro: "Evening. License and registration. Do you know why I stopped you?",
  cop_ask_drinking: 'Have you had anything to drink tonight?',
  player_no_1: 'No, officer.',
  player_no_2: 'No, nothing at all.',
  player_no_3: 'Just one, hours ago.',
  player_no_4: "No sir, I'm just tired.",
  player_no_5: "I'm fine, really.",
  cop_eyes_over_here: 'Eyes over here, please. Look at me.',
  cop_one_leg_instr: 'Stand on one leg, raise the other foot and count out loud until I say stop.',
  cop_one_leg_done: 'Okay, you can put your foot down.',
  cop_finger_instr: 'Close your eyes and touch the tip of your nose with your finger when I say.',
  cop_finger_done: 'Alright, open your eyes.',
  cop_reading_instr: 'Read the lines on this card out loud for me.',
  cop_thinking: 'Give me a moment.',
  cop_released: "You're free to go. Drive safely.",
  cop_arrested: "I'm placing you under arrest for driving under the influence.",
};

export interface Voice {
  /** Resolves when the line has finished. */
  play(lineId: LineId): Promise<void>;
  /** Called from a user gesture (menu Start) so the browser lets audio play. */
  unlock?(): void;
}

export function estimateDurationMs(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(SUBTITLE_MIN_MS, (words / SUBTITLE_WORDS_PER_SECOND) * 1000);
}

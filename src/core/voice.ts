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

export interface Voice {
  /** Resolves when the line has finished. */
  play(lineId: LineId): Promise<void>;
}

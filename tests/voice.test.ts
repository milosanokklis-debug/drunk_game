import { describe, expect, it } from 'vitest';
import { SUBTITLE_MIN_MS } from '../src/config/tuning';
import { LINE_IDS, LINE_TEXT, estimateDurationMs } from '../src/core/voice';

describe('voice (step 4)', () => {
  it('lists every line ID from the project doc', () => {
    expect([...LINE_IDS].sort()).toEqual(
      [
        'cop_pull_over', 'cop_license_intro', 'cop_ask_drinking',
        'player_no_1', 'player_no_2', 'player_no_3', 'player_no_4', 'player_no_5',
        'cop_eyes_over_here', 'cop_one_leg_instr', 'cop_one_leg_done', 'cop_finger_instr',
        'cop_finger_done', 'cop_reading_instr', 'cop_thinking', 'cop_released', 'cop_arrested',
      ].sort(),
    );
    expect(LINE_IDS).toHaveLength(17);
    for (const id of LINE_IDS) expect(LINE_TEXT[id].length).toBeGreaterThan(0);
  });

  it('estimates longer durations for more words, with a minimum', () => {
    const short = estimateDurationMs('Hi.');
    const long = estimateDurationMs('Step out of the vehicle and walk nine steps heel to toe along the line, then turn around.');
    expect(short).toBe(SUBTITLE_MIN_MS);
    expect(estimateDurationMs('')).toBe(SUBTITLE_MIN_MS);
    expect(long).toBeGreaterThan(short);
    expect(estimateDurationMs('one two three four five six seven eight nine ten eleven twelve')).toBeGreaterThan(
      estimateDurationMs('one two three four five six'),
    );
  });
});

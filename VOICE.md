# Voice

Voice lines live in `public/voice/`. `public/voice/lines.json` lists every line as `{id, speaker, text, file}`. The game
loads it at runtime and plays `file` through Web Audio. A line with no file (or a file that fails to load or decode) still
shows its subtitle and waits for an estimated duration (`estimateDurationMs`), so the game never stalls.

## Adding recordings

1. Record each line and save it as `public/voice/<id>.mp3` (the paths below). `.ogg` or `.wav` also work: change that
   line's `file` in `lines.json`. Keep `file` relative (`voice/<id>.mp3`) so it works behind the tunnel.
2. Keep `text` in `lines.json` equal to `LINE_TEXT` in `src/core/voice.ts` (a test checks this).
3. Redeploy: `./scripts/deploy.sh` (once the local-deploy section adds it), or until then `docker compose up -d --build`.

Audio starts on the menu Start tap (browsers need a user gesture). The `?phase=` deep link skips Start, so audio may stay
silent there; subtitles still show.

## Script

| ID | Speaker | Text | File |
|---|---|---|---|
| `cop_pull_over` | cop | Pull over to the side of the road, please. | `voice/cop_pull_over.mp3` |
| `cop_license_intro` | cop | Evening. License and registration. Do you know why I stopped you? | `voice/cop_license_intro.mp3` |
| `cop_ask_drinking` | cop | Have you had anything to drink tonight? | `voice/cop_ask_drinking.mp3` |
| `player_no_1` | player | No, officer. | `voice/player_no_1.mp3` |
| `player_no_2` | player | No, nothing at all. | `voice/player_no_2.mp3` |
| `player_no_3` | player | Just one, hours ago. | `voice/player_no_3.mp3` |
| `player_no_4` | player | No sir, I'm just tired. | `voice/player_no_4.mp3` |
| `player_no_5` | player | I'm fine, really. | `voice/player_no_5.mp3` |
| `cop_eyes_over_here` | cop | Eyes over here, please. Look at me. | `voice/cop_eyes_over_here.mp3` |
| `cop_one_leg_instr` | cop | Stand on one leg, raise the other foot and count out loud until I say stop. | `voice/cop_one_leg_instr.mp3` |
| `cop_one_leg_done` | cop | Okay, you can put your foot down. | `voice/cop_one_leg_done.mp3` |
| `cop_finger_instr` | cop | Close your eyes and touch the tip of your nose with your finger when I say. | `voice/cop_finger_instr.mp3` |
| `cop_finger_done` | cop | Alright, open your eyes. | `voice/cop_finger_done.mp3` |
| `cop_reading_instr` | cop | Read the lines on this card out loud for me. | `voice/cop_reading_instr.mp3` |
| `cop_thinking` | cop | Give me a moment. | `voice/cop_thinking.mp3` |
| `cop_released` | cop | You're free to go. Drive safely. | `voice/cop_released.mp3` |
| `cop_arrested` | cop | I'm placing you under arrest for driving under the influence. | `voice/cop_arrested.mp3` |

## Ambience and siren

Synthesized (no files) in `src/voice/ambience.ts`, tuned in `src/config/tuning.ts`. Night wind starts on the Start tap.
The `ambience` object is created in `src/main.ts` but is not on `GameContext` yet: the driving section should add it
there to call `startSiren()`, `stopSiren()` and `stopAll()` (`startNight()` is idempotent).

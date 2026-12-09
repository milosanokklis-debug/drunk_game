/** Every tunable number in the game lives here. */

export const BAC_OPTIONS = [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3] as const;
export const DEFAULT_BAC = 0.08;

export const COMFORT_SCALE_FULL = 1;
export const COMFORT_SCALE_REDUCED = 0.5;
export const MAX_BAC_FOR_INTENSITY = 0.3;

export const DEEP_LINK_BAC_MIN = 0;
export const DEEP_LINK_BAC_MAX = 0.3;

export const PLACEHOLDER_FLASH_MS = 500;

export const SUBTITLE_WORDS_PER_SECOND = 2.5;
export const SUBTITLE_MIN_MS = 1200;

export const MOUSE_SENSITIVITY = 0.0025;
export const MAX_PITCH_RAD = 1.4;
export const XR_STICK_DEADZONE = 0.15;

export const EYE_HEIGHT_M = 1.2;
export const RIG_START_Z = 0;

export const UI_DISTANCE_M = 1.6;
/** Menu BAC buttons: one row of BAC_OPTIONS.length, centred on the panel. */
export const MENU_BAC_BUTTON_W_M = 0.15;
export const MENU_BAC_BUTTON_SPACING_M = 0.17;
export const UI_PX_PER_M = 400;
export const SUBTITLE_Y_M = -0.4;
/** Closer than UI_DISTANCE_M so subtitles never z-fight with a menu. */
export const SUBTITLE_DISTANCE_M = 1.3;
export const CONTROLLER_RAY_M = 3;

export const CAMERA_FOV_DEG = 70;
export const CAMERA_NEAR_M = 0.05;
export const GROUND_SIZE_M = 400;

export const FOG_NEAR_M = 10;
export const FOG_FAR_M = 120;
export const MAX_FRAME_DT_S = 0.1;

export const SWAY_ROLL_RAD = 0.14;
export const SWAY_PITCH_RAD = 0.16;
export const SWAY_HZ = 0.22;
export const SPIN_YAW_RAD = 0.4;
/** Above CRAZY_BAC, pitch and yaw amplitude grows CRAZY_GAIN times faster with BAC (no jump at CRAZY_BAC). */
export const CRAZY_BAC = 0.2;
export const CRAZY_GAIN = 2.5;
export const SPIN_RATE_RAD_S = 0.45;
export const HEAD_LAG_TAU_S = 0.7;
export const HEAD_LAG_MAX_RAD = 1;
export const FOG_NEAR_MAX_M = 1.5;
export const FOG_FAR_MAX_M = 28;
export const VIGNETTE_MAX_OPACITY = 0.85;
export const VIGNETTE_DISTANCE_M = 0.1;
export const VIGNETTE_INNER_M = 0.05;
export const VIGNETTE_OUTER_M = 0.4;
/** Blackouts above BLACKOUT_MIN_BAC: the gap and length move from the first value at the min BAC to the second at MAX_BAC_FOR_INTENSITY; length is times the comfort scale and includes the fades. */
export const BLACKOUT_MIN_BAC = 0.15;
export const BLACKOUT_GAP_S = [13, 8] as const;
export const BLACKOUT_GAP_JITTER_S = 2;
export const BLACKOUT_LENGTH_S = [1.2, 1.9] as const;
export const BLACKOUT_FADE_S = 0.25;
/** Blur from BLUR_MIN_BAC up to full at MAX_BAC_FOR_INTENSITY, pulsing: each BLUR_PERIOD_S ramps up over BLUR_RAMP_S, holds BLUR_HOLD_S, ramps down, never dropping below BLUR_FLOOR of the peak. Desktop: CSS blur up to BLUR_MAX_PX. Headset: grey haze up to HAZE_MAX_OPACITY and fog pulled in to HAZE_FOG_NEAR_M/HAZE_FOG_FAR_M. */
export const BLUR_MIN_BAC = 0.04;
export const BLUR_PERIOD_S = 8;
export const BLUR_RAMP_S = 2;
export const BLUR_HOLD_S = 3;
export const BLUR_FLOOR = 0.8;
export const BLUR_MAX_PX = 30;
/** Blur grows as the linear ramp to this power, so it is strong early. */
export const BLUR_CURVE = 0.35;
/** Cop car headlights: warm white spots, subtle so they do not blind. */
export const COP_HEADLIGHT_INTENSITY = 25;
export const COP_HEADLIGHT_RANGE_M = 14;
export const COP_HEADLIGHT_ANGLE_RAD = 0.5;
export const HAZE_MAX_OPACITY = 0.8;
export const HAZE_FOG_NEAR_M = 0.5;
export const HAZE_FOG_FAR_M = 12;
export const LENS_PLANE_DISTANCE_M = 0.08;
export const LENS_PLANE_SIZE_M = 1;
export const STEER_LAG_TAU_S = 0.7;
export const STEER_LAG_MIN_TAU_S = 0.025;
export const STEER_OVERCORRECTION_GAIN = 0.85;
export const STEER_SUBSTEP_S = 1 / 120;

export const CRUISE_SPEED_MS = 20;
export const ROAD_MIN_DRIVE_S = 30;
export const ROAD_WIDTH_M = 7;
export const ROAD_OFF_MARGIN_M = 0.5;
export const ROAD_START = { x: -110, z: 130 } as const;
/** The route from ROAD_START heading -z; turnDeg > 0 bends left, 0 is straight. The U-turns and the last bend are under 25 m radius. */
export const ROAD_SEGMENTS: readonly { lengthM: number; turnDeg: number }[] = [
  { lengthM: 90, turnDeg: 0 },
  { lengthM: 50, turnDeg: 25 },
  { lengthM: 50, turnDeg: -25 },
  { lengthM: 30, turnDeg: 0 },
  { lengthM: Math.PI * 20, turnDeg: -180 },
  { lengthM: 60, turnDeg: 0 },
  { lengthM: 40, turnDeg: 30 },
  { lengthM: 40, turnDeg: -30 },
  { lengthM: 40, turnDeg: 0 },
  { lengthM: Math.PI * 22, turnDeg: 180 },
  { lengthM: 120, turnDeg: 0 },
  { lengthM: Math.PI * 9, turnDeg: -90 },
  { lengthM: 60, turnDeg: 0 },
];

export const FOREST_SEED = 1;
export const TREE_SPACING_M = 4;
export const TREE_CLEARANCE_M = 2;
export const TREE_BAND_M = 22;
export const TREE_TRUNK_RADIUS_M = 0.3;
export const TREE_SCALE_MIN = 0.8;
export const TREE_SCALE_MAX = 1.4;
export const ROAD_MESH_STEP_M = 2;
export const ROAD_LINE_DASH_M = 3;

export const COLORS = {
  asphalt: '#2a2c33',
  roadLine: '#b8a24a',
  trunk: '#3b2a1e',
  leaves: '#1d3a24',
  leavesTop: '#24482c',
  playerPaint: '#6b2230',
  copPaint: '#121318',
  copDoor: '#d9dde4',
  tyre: '#0e0e10',
  window: '#0b1220',
  headlight: '#fff3c4',
  taillight: '#a01818',
  dash: '#1a1b20',
  red: '#ff2020',
  redOff: '#3a0808',
  blue: '#2050ff',
  blueOff: '#080c3a',
  uniform: '#1c2840',
  skin: '#c89a78',
  glove: '#2fbf3a',
  badge: '#d8b545',
  clipboard: '#7a5634',
  page: '#f2f0e6',
  seat: '#25262b',
  cage: '#8a8f99',
  haze: '#a4a9b3',
} as const;

/** Stop scene: car centres this far outside the road edge, cop car this far behind. */
export const STOP_CAR_OFFSET_M = 0.5;
export const STOP_COP_CAR_GAP_M = 7;

/** Driver eye in car-local metres (origin on the ground at the car centre, forward -z). */
export const DRIVER_EYE = { x: -0.37, y: 1.15, z: 0.25 } as const;
export const COP_FLASH_HZ = 2;

export const NIGHT_VOLUME = 0.06;
export const NIGHT_LOWPASS_HZ = 400;
export const SIREN_VOLUME = 0.12;
export const SIREN_LOW_HZ = 650;
export const SIREN_HIGH_HZ = 1400;
export const SIREN_PERIOD_S = 3;

/** Drive phase timeline (seconds from the start of the drive). */
export const DRIVE_RAMP_S = 15;
export const DRIVE_COP_S = 15;
export const DRIVE_AUTO_STOP_S = 25;
export const DRIVE_MAX_S = 30;
/** Further than this from the centreline counts as a crash. */
export const DRIVE_CRASH_OFF_ROAD_M = 12;
/** Yaw rate at full steer and cruise speed (the tightest bend needs about 1 rad/s); the pull to one side at full intensity. */
export const DRIVE_YAW_RATE_RAD_S = 1.4;
export const DRIVE_PULL_RAD_S = 0.15;
/** Auto pull-over: aims this far ahead along the road at the stop lane. */
export const DRIVE_AUTO_AIM_M = 10;
/** The brake acts this late at full intensity. */
export const DRIVE_BRAKE_DELAY_MAX_S = 0.6;
export const DRIVE_BRAKE_DECEL_MS2 = 6;
export const DRIVE_BRAKE_THRESHOLD = 0.3;
export const DRIVE_CAR_RADIUS_M = 0.9;
/** Start and cop lane: right of the centreline; auto pull-over target: near the right edge. */
export const DRIVE_LANE_M = ROAD_WIDTH_M / 4;
export const DRIVE_STOP_LANE_M = ROAD_WIDTH_M / 2 - 1;
export const DRIVE_COP_GAP_M = 12;
export const STEERING_WHEEL_MAX_RAD = 1.5;
export const CRASH_MESSAGE_MS = 2500;

/** Look-away detector: head this far from the cop for this long fires once, then waits out the cooldown. */
export const LOOK_AWAY_ANGLE_DEG = 100;
export const LOOK_AWAY_HOLD_S = 1.5;
export const LOOK_AWAY_COOLDOWN_S = 8;

/** Stop phases: road position of the stop, the cop's distance from the player, fade and hold times. */
export const STOP_S = 60;
export const STOP_PLAYER_DISTANCE_M = 1.5;
export const PULLOVER_FADE_MS = 800;
export const PULLOVER_HOLD_MS = 2500;

/** Question buttons: size, spacing, and how far BAC (up to QUESTION_MAX_BAC) shrinks, drifts and jitters them. */
export const QUESTION_MAX_BAC = 0.3;
export const QUESTION_BUTTON_W_M = 0.6;
export const QUESTION_BUTTON_H_M = 0.11;
export const QUESTION_BUTTON_GAP_M = 0.15;
export const QUESTION_SHRINK_MAX = 0.55;
export const QUESTION_DRIFT_M = 0.12;
export const QUESTION_DRIFT_HZ = 0.35;
export const QUESTION_JITTER_M = 0.02;
export const QUESTION_JITTER_HZ = 9;

/** One-leg test: score = 100 - sway (RMS sideways offset, points per cm) - drops (head falls ONE_LEG_DROP_M below its max within the window). */
export const ONE_LEG_DURATION_S = 30;
/** The "Stand on one leg" text stays up this long after it appears. */
export const ONE_LEG_MESSAGE_S = 5;
export const ONE_LEG_SWAY_PENALTY_PER_CM = 4;
export const ONE_LEG_DROP_M = 0.1;
export const ONE_LEG_DROP_WINDOW_S = 1;
export const ONE_LEG_DROP_PENALTY = 15;

/** Finger test: the ball traces a Lissajous curve this far in front of the eyes; within FINGER_ON_TARGET_DEG counts as following. */
export const FINGER_DURATION_S = 30;
export const FINGER_ON_TARGET_DEG = 10;
export const FINGER_DISTANCE_M = 0.8;
export const FINGER_PATH_W_M = 0.35;
export const FINGER_PATH_H_M = 0.2;
export const FINGER_PATH_HZ_X = 0.1;
export const FINGER_PATH_HZ_Y = 0.15;
export const FINGER_BALL_M = 0.08;

/** Reading test: READING_WORDS random words; 100 points at READING_FULL_S or faster, 0 at READING_ZERO_S or slower, linear between. */
export const READING_WORDS = 40;
export const READING_WORDS_PER_LINE = 5;
export const READING_FULL_S = 10;
export const READING_ZERO_S = 40;
export const READING_PANEL_W_M = 0.9;
export const READING_PANEL_H_M = 1;
export const READING_DONE_W_M = 0.4;
export const READING_DONE_H_M = 0.11;

/** Verdict: weighted total of the four scores minus a capped look-away penalty (shown on results); below VERDICT_ARREST_BELOW is arrested. */
export const VERDICT_WEIGHTS = { drive: 0.2, 'test-one-leg': 0.35, 'test-finger': 0.35, 'test-reading': 0.1 } as const;
export const VERDICT_ARREST_BELOW = 60;
/** Breathalyzer: each message holds this long; the reading is the target BAC, and 0.08 or more is arrested. */
export const BREATHALYZER_HOLD_S = 2.5;
export const BREATHALYZER_LIMIT = 0.08;
export const BREATHALYZER_SIZE_M = { w: 0.06, h: 0.14, d: 0.04 } as const;
/** Below the right shoulder pivot, just past the glove centre (-0.68). */
export const BREATHALYZER_Y_M = -0.8;
export const VERDICT_LOOK_AWAY_PENALTY = 2;
export const VERDICT_LOOK_AWAY_CAP = 10;
export const VERDICT_FADE_MS = 800;
export const VERDICT_HOLD_MS = 1500;
export const DOOR_SLAM_VOLUME = 0.5;
export const DOOR_SLAM_S = 0.25;

/** Garbling: share of letters touched at QUESTION_MAX_BAC, and how often labels are re-garbled. */
export const GARBLE_MAX_RATIO = 0.4;
export const GARBLE_INTERVAL_S = 0.5;

/** Reading clipboard sway at QUESTION_MAX_BAC. */
export const READING_SWAY_M = 0.06;
export const READING_SWAY_HZ = 0.4;

/** Menus draw over the scene; subtitles draw over menus. */
export const UI_RENDER_ORDER = 10;
export const SUBTITLE_RENDER_ORDER = 11;

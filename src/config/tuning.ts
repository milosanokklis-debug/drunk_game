/** Every tunable number in the game lives here. */

export const BAC_OPTIONS = [0, 0.04, 0.08, 0.12, 0.16, 0.2] as const;
export const DEFAULT_BAC = 0.08;

export const COMFORT_SCALE_FULL = 1;
export const COMFORT_SCALE_REDUCED = 0.5;
export const MAX_BAC_FOR_INTENSITY = 0.2;

export const DEEP_LINK_BAC_MIN = 0;
export const DEEP_LINK_BAC_MAX = 0.25;

export const PLACEHOLDER_FLASH_MS = 500;

export const SUBTITLE_WORDS_PER_SECOND = 2.5;
export const SUBTITLE_MIN_MS = 1200;

export const MOUSE_SENSITIVITY = 0.0025;
export const MAX_PITCH_RAD = 1.4;
export const XR_STICK_DEADZONE = 0.15;

export const EYE_HEIGHT_M = 1.2;
export const RIG_START_Z = 0;

export const UI_DISTANCE_M = 1.6;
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

export const SWAY_ROLL_RAD = 0.07;
export const SWAY_PITCH_RAD = 0.04;
export const SWAY_HZ = 0.22;
export const SPIN_YAW_RAD = 0.1;
export const SPIN_RATE_RAD_S = 0.45;
export const HEAD_LAG_TAU_S = 0.35;
export const HEAD_LAG_MAX_RAD = 0.5;
export const FOG_NEAR_MAX_M = 1.5;
export const FOG_FAR_MAX_M = 28;
export const VIGNETTE_MAX_OPACITY = 0.85;
export const VIGNETTE_DISTANCE_M = 0.1;
export const VIGNETTE_INNER_M = 0.05;
export const VIGNETTE_OUTER_M = 0.4;
export const STEER_LAG_TAU_S = 0.35;
export const STEER_LAG_MIN_TAU_S = 0.025;
export const STEER_OVERCORRECTION_GAIN = 0.7;
export const STEER_SUBSTEP_S = 1 / 120;

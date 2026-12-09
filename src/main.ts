import {
  BufferGeometry,
  Color,
  Fog,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Timer,
  Vector3,
  WebGLRenderer,
} from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import {
  CAMERA_FOV_DEG,
  CAMERA_NEAR_M,
  COMFORT_SCALE_FULL,
  COMFORT_SCALE_REDUCED,
  CONTROLLER_RAY_M,
  DEFAULT_BAC,
  EYE_HEIGHT_M,
  FOG_FAR_M,
  FOG_NEAR_M,
  GROUND_SIZE_M,
  MAX_FRAME_DT_S,
  RIG_START_Z,
} from './config/tuning';
import type { GameContext } from './core/context';
import { parseDeepLink } from './core/deeplink';
import { createInput } from './core/input';
import { createBacEffects } from './effects/bacEffects';
import { effectsEnabledFor } from './effects/math';
import { isVerdictCutscene } from './phases/verdict';
import { addBlackout, addHaze, addVignette } from './effects/vignette';
import { PhaseMachine } from './core/phases';
import { createRunState } from './core/run';
import './phases';
import { startEffectsPlayground } from './phases/effects';
import { startGallery } from './phases/gallery';
import { tickLookAway } from './services/lookAway';
import { createUi } from './ui/ui';
import { createAmbience } from './voice/ambience';
import { createWebAudioVoice } from './voice/webAudioVoice';

const NIGHT = new Color('#070a14');

const renderer = new WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
document.body.append(renderer.domElement);

const scene = new Scene();
scene.background = NIGHT;
scene.fog = new Fog(NIGHT, FOG_NEAR_M, FOG_FAR_M);
scene.add(new HemisphereLight('#7a8cc2', '#141018', 0.8));

const worldRoot = new Group();
const ground = new Mesh(new PlaneGeometry(GROUND_SIZE_M, GROUND_SIZE_M), new MeshLambertMaterial({ color: '#15181f' }));
ground.rotation.x = -Math.PI / 2;
worldRoot.add(ground);
scene.add(worldRoot);

const rig = new Group();
rig.position.z = RIG_START_Z;
const camera = new PerspectiveCamera(CAMERA_FOV_DEG, window.innerWidth / window.innerHeight, CAMERA_NEAR_M, FOG_FAR_M * 2);
camera.position.y = EYE_HEIGHT_M;
rig.add(camera);
scene.add(rig);

const rayGeometry = new BufferGeometry().setFromPoints([new Vector3(), new Vector3(0, 0, -CONTROLLER_RAY_M)]);
for (const i of [0, 1]) {
  const controller = renderer.xr.getController(i);
  controller.add(new Line(rayGeometry, new LineBasicMaterial({ color: '#9fb4ff' })));
  rig.add(controller);
}

const link = parseDeepLink(window.location.search);
const ui = createUi(camera);
const input = createInput(renderer, camera);
const run = createRunState(link.bac ?? DEFAULT_BAC, false);
const bac = createBacEffects({
  scene,
  worldRoot,
  vignette: addVignette(camera),
  blackout: addBlackout(camera),
  haze: addHaze(camera),
  isPresenting: () => renderer.xr.isPresenting,
  setBlur: (px) => {
    renderer.domElement.style.filter = px > 0 ? `blur(${px.toFixed(1)}px)` : '';
  },
  comfortScale: () => (ctx.run.reducedEffects ? COMFORT_SCALE_REDUCED : COMFORT_SCALE_FULL),
});
bac.setLevel(run.targetBac);

let audioContext: AudioContext | null = null;
const getAudioContext = () =>
  (audioContext ??= typeof AudioContext === 'undefined' ? null : new AudioContext());
const voice = createWebAudioVoice(ui, {
  fetch: (url) => fetch(url),
  getContext: getAudioContext,
  baseUrl: import.meta.env.BASE_URL,
});
const ambience = createAmbience(getAudioContext);

const ctx: GameContext = {
  renderer,
  scene,
  worldRoot,
  rig,
  input,
  bac,
  voice: {
    play: (id) => voice.play(id),
    unlock() {
      voice.unlock();
      ambience.startNight();
    },
  },
  siren: { start: () => ambience.startSiren(), stop: () => ambience.stopSiren() },
  doorSlam: () => ambience.doorSlam(),
  run,
  ui,
  goTo: (phase) => machine.goTo(phase),
};
const machine = new PhaseMachine(ctx);
const updateGallery = link.playground === 'gallery' ? startGallery(ctx) : null;
if (link.playground === 'effects') startEffectsPlayground(ctx);
else if (!updateGallery) machine.goTo(link.phase ?? 'menu');

const offerVr = async () => {
  if (link.desktop || !(await navigator.xr?.isSessionSupported('immersive-vr'))) return;
  document.body.append(VRButton.createButton(renderer));
};
offerVr().catch((error: unknown) => console.warn('WebXR check failed; desktop mode only', error));

document.addEventListener('pointerlockchange', () => {
  document.body.classList.toggle('locked', document.pointerLockElement === renderer.domElement);
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const timer = new Timer();
renderer.setAnimationLoop((time) => {
  timer.update(time);
  const dt = Math.min(timer.getDelta(), MAX_FRAME_DT_S);
  machine.update(dt);
  updateGallery?.(dt);
  tickLookAway(dt, ctx);
  const effects = effectsEnabledFor(machine.current, isVerdictCutscene(), ui.isTextShown());
  bac.setBlurEnabled(effects);
  bac.setMotionEnabled(effects);
  bac.setBlackoutEnabled(effects);
  bac.update(dt, input);
  ui.update(input);
  renderer.render(scene, camera);
});

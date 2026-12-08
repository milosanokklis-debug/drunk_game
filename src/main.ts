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
  COMFORT_SCALE_FULL,
  COMFORT_SCALE_REDUCED,
  DEFAULT_BAC,
  EYE_HEIGHT_M,
  FOG_FAR_M,
  FOG_NEAR_M,
  MAX_FRAME_DT_S,
  RIG_START_Z,
} from './config/tuning';
import { createPlaceholderBac } from './core/bac';
import type { GameContext } from './core/context';
import { parseDeepLink } from './core/deeplink';
import { createInput } from './core/input';
import { PhaseMachine } from './core/phases';
import { createRunState } from './core/run';
import './phases';
import { createUi } from './ui/ui';
import { createPlaceholderVoice } from './voice/placeholderVoice';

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
const ground = new Mesh(new PlaneGeometry(400, 400), new MeshLambertMaterial({ color: '#15181f' }));
ground.rotation.x = -Math.PI / 2;
worldRoot.add(ground);
scene.add(worldRoot);

const rig = new Group();
rig.position.z = RIG_START_Z;
const camera = new PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, FOG_FAR_M * 2);
camera.position.y = EYE_HEIGHT_M;
rig.add(camera);
scene.add(rig);

const rayGeometry = new BufferGeometry().setFromPoints([new Vector3(), new Vector3(0, 0, -3)]);
for (const i of [0, 1]) {
  const controller = renderer.xr.getController(i);
  controller.add(new Line(rayGeometry, new LineBasicMaterial({ color: '#9fb4ff' })));
  rig.add(controller);
}

const link = parseDeepLink(window.location.search);
const ui = createUi(rig, camera);
const input = createInput(renderer, camera);
const run = createRunState(link.bac ?? DEFAULT_BAC, false);
const bac = createPlaceholderBac(() => (ctx.run.reducedEffects ? COMFORT_SCALE_REDUCED : COMFORT_SCALE_FULL));
bac.setLevel(run.targetBac);

const ctx: GameContext = {
  renderer,
  scene,
  worldRoot,
  rig,
  input,
  bac,
  voice: createPlaceholderVoice(ui),
  run,
  ui,
  goTo: (phase) => machine.goTo(phase),
};
const machine = new PhaseMachine(ctx);
machine.goTo(link.phase ?? 'menu');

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
  bac.update(dt, input);
  ui.update(input);
  renderer.render(scene, camera);
});

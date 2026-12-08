import { Mesh, type Object3D } from 'three';
import { DRIVER_EYE, EYE_HEIGHT_M, FOREST_SEED, ROAD_WIDTH_M } from '../config/tuning';
import type { GameContext } from '../core/context';
import { Button } from '../ui/button';
import { Panel } from '../ui/panel';
import { createBackSeat } from '../world/backSeat';
import { createCop } from '../world/cop';
import { createCopCar } from '../world/copCar';
import { createPlayerCar } from '../world/playerCar';
import { createRoad } from '../world/road';
import { createRoadMesh } from '../world/roadMesh';
import { createStopScene } from '../world/stopScene';
import { createForest } from '../world/trees';

const STOP_S = 60;
const SHOWROOM = { x: 80, z: 60, spacing: 8, viewDistance: 6 };

interface View {
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** `?phase=gallery` playground (not a Phase): every world builder on show; A/D or the buttons cycle views. Returns the per-frame update. */
export function startGallery(ctx: GameContext): (dt: number) => void {
  const road = createRoad();
  const stop = createStopScene(road, STOP_S);
  const player = createPlayerCar();
  const copCar = createCopCar();
  const cop = createCop();
  const backSeat = createBackSeat();
  const slot = (i: number) => SHOWROOM.x + i * SHOWROOM.spacing;
  const showroom: Object3D[] = [player.exterior, player.cockpit, copCar.group, cop.group, backSeat];
  const slots = [0, 0, 1, 2, 3];
  showroom.forEach((o, i) => o.position.set(slot(slots[i]!), 0, SHOWROOM.z));
  cop.group.rotation.y = Math.PI;
  ctx.worldRoot.add(createRoadMesh(road), createForest(road, FOREST_SEED).mesh, stop.group, ...showroom);

  const start = road.centerAt(0);
  const behindStop = road.centerAt(STOP_S - 18);
  const lateral = ROAD_WIDTH_M / 2 - 1;
  const seated = DRIVER_EYE.y - EYE_HEIGHT_M;
  const front = (i: number, label: string): View => ({ label, x: slot(i), y: 0, z: SHOWROOM.z + SHOWROOM.viewDistance, yaw: 0 });
  const views: View[] = [
    { label: 'Road and forest', x: start.x, y: 0, z: start.z, yaw: start.heading },
    {
      label: 'Roadside stop',
      x: behindStop.x + Math.cos(behindStop.heading) * lateral,
      y: 0,
      z: behindStop.z - Math.sin(behindStop.heading) * lateral,
      yaw: behindStop.heading,
    },
    front(0, 'Player car'),
    { label: 'Cockpit', x: slot(0) + DRIVER_EYE.x, y: seated, z: SHOWROOM.z + DRIVER_EYE.z, yaw: 0 },
    front(1, 'Cop car'),
    { ...front(2, 'Cop'), z: SHOWROOM.z + 3 },
    { label: 'Back seat', x: slot(3), y: seated, z: SHOWROOM.z + 0.1, yaw: 0 },
  ];

  const panel = new Panel(1.2, 0.34);
  panel.position.y = 0.55;
  let index = 0;
  const show = (next: number) => {
    index = (next + views.length) % views.length;
    const view = views[index]!;
    ctx.rig.position.set(view.x, view.y, view.z);
    ctx.rig.rotation.y = view.yaw;
    panel.setLines([`Gallery ${index + 1}/${views.length}: ${view.label}`, 'A / D or the buttons']);
  };
  const prev = new Button('<', 0.18, 0.12, () => show(index - 1));
  prev.position.set(-0.45, -0.08, 0.01);
  const next = new Button('>', 0.18, 0.12, () => show(index + 1));
  next.position.set(0.45, -0.08, 0.01);
  panel.add(prev, next);
  panel.traverse((o) => {
    if (o instanceof Mesh) {
      o.material.depthTest = false;
      o.renderOrder = 1;
    }
  });
  ctx.ui.show(panel);
  show(0);

  let t = 0;
  let lastSteer = 0;
  return (dt) => {
    t += dt;
    stop.copCar.setLights(t);
    copCar.setLights(t);
    cop.nodes.rightArm.rotation.x = -1.2 + 0.4 * Math.sin(t * 2);
    const steer = Math.round(ctx.input.steer());
    if (steer !== 0 && steer !== lastSteer) show(index + steer);
    lastSteer = steer;
  };
}

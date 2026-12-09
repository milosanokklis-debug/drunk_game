import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { UI_PX_PER_M, UI_RENDER_ORDER } from '../config/tuning';

const FONT = 'system-ui, sans-serif';

/** A plane showing a canvas; subclasses redraw it with `paint`. */
export class CanvasPlane extends Mesh<PlaneGeometry, MeshBasicMaterial> {
  protected readonly canvas: HTMLCanvasElement;
  protected readonly g: CanvasRenderingContext2D;
  private readonly texture: CanvasTexture;

  constructor(widthM: number, heightM: number) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(widthM * UI_PX_PER_M);
    canvas.height = Math.round(heightM * UI_PX_PER_M);
    const g = canvas.getContext('2d');
    if (!g) throw new Error('2d canvas context is not available');
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    super(new PlaneGeometry(widthM, heightM), new MeshBasicMaterial({ map: texture, transparent: true, fog: false, depthTest: false }));
    this.renderOrder = UI_RENDER_ORDER;
    this.canvas = canvas;
    this.g = g;
    this.texture = texture;
  }

  protected paint(background: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): void {
    const { g, canvas } = this;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = background;
    g.beginPath();
    g.roundRect(0, 0, canvas.width, canvas.height, canvas.height * 0.06);
    g.fill();
    draw(g, canvas.width, canvas.height);
    this.texture.needsUpdate = true;
  }

  protected static font(px: number, bold = false): string {
    return `${bold ? '600 ' : ''}${Math.round(px)}px ${FONT}`;
  }
}

/** World-space text panel: the first line is the title. Add Buttons as children. */
export class Panel extends CanvasPlane {
  constructor(widthM: number, heightM: number, lines: readonly string[] = []) {
    super(widthM, heightM);
    this.setLines(lines);
  }

  setLines(lines: readonly string[]): void {
    this.paint('rgba(12, 16, 28, 0.88)', (g, w) => {
      const line = UI_PX_PER_M * 0.07;
      g.fillStyle = '#e8ecf4';
      g.textAlign = 'center';
      g.textBaseline = 'top';
      lines.forEach((text, i) => {
        g.font = CanvasPlane.font(i === 0 ? line * 1.3 : line, i === 0);
        g.fillText(text, w / 2, line * 0.6 + i * line * 1.35, w * 0.92);
      });
    });
  }
}

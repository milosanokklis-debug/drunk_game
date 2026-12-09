import { CanvasPlane } from './panel';

/** World-space button; the Ui hovers and presses it from the pointer ray. */
export class Button extends CanvasPlane {
  private hovered = false;
  private pressed = false;
  private active = false;

  constructor(
    private label: string,
    widthM: number,
    heightM: number,
    private readonly onPress: () => void,
  ) {
    super(widthM, heightM);
    this.redraw();
  }

  setLabel(label: string): void {
    if (label === this.label) return;
    this.label = label;
    this.redraw();
  }

  /** Marks the button as the current choice (e.g. the selected BAC). */
  setActive(active: boolean): void {
    this.active = active;
    this.redraw();
  }

  setHovered(hovered: boolean): void {
    if (hovered === this.hovered) return;
    this.hovered = hovered;
    if (!hovered) this.pressed = false;
    this.redraw();
  }

  press(): void {
    this.pressed = true;
    this.redraw();
    this.onPress();
  }

  private redraw(): void {
    const background = this.pressed ? '#f2b33d' : this.hovered ? '#3d5a9e' : this.active ? '#2c6e49' : '#1f2a44';
    this.paint(background, (g, w, h) => {
      g.fillStyle = this.pressed ? '#10131c' : '#f4f6fb';
      g.font = CanvasPlane.font(h * 0.45, true);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(this.label, w / 2, h / 2, w * 0.9);
    });
  }
}

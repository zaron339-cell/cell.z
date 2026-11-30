import { gamepadButtonLabels, type GamepadDiagramState, type GamepadFamily } from './gamepad';
import './gamepadDiagram.css';
import type { DitaSettings } from './ditaSettings';

function diagramArtwork(family: GamepadFamily, interactive: boolean): string {
  const labels = gamepadButtonLabels[family];
  const symmetric = family === 'playstation';

  const control = (index: number, shape: string, extra = '') => `
    <g class="pad-control ${extra}" data-pad-control="${index}"
      ${interactive ? `role="button" tabindex="0" aria-label="${labels[index]}"` : ''}>
      ${shape}
    </g>`;
  const circle = (index: number, x: number, y: number, radius: number, mark = '') =>
    control(index, `<circle class="pad-surface" cx="${x}" cy="${y}" r="${radius}"/>
      ${mark ? `<text class="pad-mark" x="${x}" y="${y}">${mark}</text>` : ''}`);
  const rect = (index: number, x: number, y: number, w: number, h: number, radius: number) =>
    control(index, `<rect class="pad-surface" x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"/>`);
  const stick = (index: number, x: number, y: number, side: number) =>
    control(index, `<circle class="pad-stick-well" cx="${x}" cy="${y}" r="28"/>
      <g data-pad-stick="${side}">
        <circle class="pad-surface" cx="${x}" cy="${y}" r="20"/>
        <circle class="pad-stick-rim" cx="${x}" cy="${y}" r="13"/>
      </g>`, 'pad-stick');
  const dpadX = symmetric ? 112 : 156;
  const dpadY = symmetric ? 117 : 167;
  const dpad = (index: number, rotation: number) => control(index, `
    <path class="pad-surface" d="M-11-25 Q-11-29-6-29 H6 Q11-29 11-25 V-14 L0-4-11-14Z"
      transform="translate(${dpadX} ${dpadY}) rotate(${rotation})"/>`);

  return `
    <svg viewBox="0 0 439 288" ${interactive ? 'role="group"' : 'role="img"'} aria-label="Gamepad">
      ${rect(6, 88, 28, 84, 29, 14)}
      ${rect(7, 256, 28, 84, 29, 14)}
      <path class="pad-body" d="M104 48H324C356 48 375 75 386 111L411 205
        C422 242 404 272 381 272C362 272 340 249 312 222
        Q296 205 273 205H154Q130 205 114 222C87 249 65 272 47 272
        C23 272 7 242 19 205L43 111C53 75 74 48 104 48Z"/>
      <path class="pad-grip" d="M48 198Q34 238 52 253M381 198Q395 238 377 253"/>
      ${rect(4, 76, 46, 89, 21, 10.5)}
      ${rect(5, 261, 45, 87, 21, 10.5)}
      ${circle(16, 214, 80, 15, '⌂')}
      ${circle(8, 182, 109, 10, '−')}
      ${circle(9, 245, 109, 10, '≡')}
      ${stick(10, symmetric ? 156 : 112, symmetric ? 172 : 117, 0)}
      ${stick(11, 266, 171, 1)}
      <circle class="pad-dpad-well" cx="${dpadX}" cy="${dpadY}" r="30"/>
      ${dpad(12, 0)}${dpad(13, 180)}${dpad(14, 270)}${dpad(15, 90)}
      ${circle(0, 316, 148, 14, labels[0])}
      ${circle(1, 342, 122, 14, labels[1])}
      ${circle(2, 289, 122, 14, labels[2])}
      ${circle(3, 316, 95, 14, labels[3])}
    </svg>`;
}

export class GamepadDiagram {
  private family: GamepadFamily | undefined;
  private controls: SVGGElement[] = [];
  private sticks: SVGGElement[] = [];

  constructor(private root: HTMLElement, private interactive = false) {}

  setColors(settings: DitaSettings): void {
    const shell = settings.gamepadShellColor || 'mist';
    const pressed = settings.gamepadPressedColor || 'green';
    if (this.root.dataset.shell !== shell) this.root.dataset.shell = shell;
    if (this.root.dataset.pressedColor !== pressed) this.root.dataset.pressedColor = pressed;
  }

  render(state: GamepadDiagramState | null): void {
    if (this.root.hidden === Boolean(state)) this.root.hidden = !state;
    if (!state) return;
    if (state.family !== this.family) {
      this.family = state.family;
      this.root.innerHTML = diagramArtwork(state.family, this.interactive);
      this.controls = Array.from(this.root.querySelectorAll<SVGGElement>('[data-pad-control]'));
      this.sticks = Array.from(this.root.querySelectorAll<SVGGElement>('[data-pad-stick]'));
    }
    for (const control of this.controls) {
      const active = Boolean(state.buttons[Number(control.dataset.padControl)]);
      control.classList.toggle('is-pressed', active);
      const pressed = String(active);
      if (this.interactive && control.getAttribute('aria-pressed') !== pressed) {
        control.setAttribute('aria-pressed', pressed);
      }
    }
    this.sticks.forEach((stick, index) => {
      const x = state.axes[index * 2] ?? 0;
      const y = state.axes[index * 2 + 1] ?? 0;
      const moved = Math.hypot(x, y) >= 0.18;
      stick.classList.toggle('is-moved', moved);
      const transform = moved ? `translate(${x * 10}px, ${y * 10}px)` : '';
      if (stick.style.transform !== transform) stick.style.transform = transform;
    });
  }
}

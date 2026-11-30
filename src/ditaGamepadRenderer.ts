import manifest from './assets/dita-gamepad/layers.json';
import { ditaBlinking } from './ditaBlink';
import { DitaTuftSpring } from './ditaTuft';
import type { GamepadLightMode } from './ditaSettings';
import { DitaHeadsetLighting } from './ditaHeadsetLighting';

const urls = import.meta.glob<string>('./assets/dita-gamepad/*.png', {
  eager: true, query: '?url', import: 'default',
});

interface GamepadPose {
  center: number;
  top: number;
  height: number;
  time: number;
  gazeX: number;
  gazeY: number;
  lowered: boolean;
  expression: 'normal' | 'tense' | 'relaxed';
  headset: boolean;
  lighting: GamepadLightMode;
  private: boolean;
}

export class DitaGamepadRenderer {
  private readonly images = new Map<string, HTMLImageElement>();
  private readonly tuft = new DitaTuftSpring();
  private readonly light = new DitaHeadsetLighting();

  constructor(onLoad: () => void) {
    for (const { file } of [...manifest.layers, ...manifest.tense.layers, ...manifest.relaxed.layers]) {
      const image = new Image();
      image.onload = onLoad;
      image.src = urls[`./assets/dita-gamepad/${file}`];
      this.images.set(file, image);
    }
  }

  get ready(): boolean {
    return [...this.images.values()].every(image => image.complete && image.naturalWidth > 0);
  }

  render(ctx: CanvasRenderingContext2D, pose: GamepadPose): void {
    const { time, headset, lowered, expression } = pose;
    const relaxed = expression === 'relaxed';
    const tense = expression === 'tense';
    const blinking = ditaBlinking(time);
    const gx = pose.private ? 0.5 : Math.max(0, Math.min(1, pose.gazeX));
    const gy = pose.private ? 0.5 : Math.max(0, Math.min(1, pose.gazeY));
    const angle = this.tuft.step(time, 0, gx, 'idle');

    const scale = pose.height / 960;
    ctx.save();
    ctx.translate(pose.center - 760 * scale, pose.top - 238 * scale);
    ctx.scale(scale, scale);
    for (const layer of relaxed ? manifest.relaxed.layers : manifest.layers) {
      const { role, file, x, y, opacity } =
        tense && layer.index === 42 ? manifest.tense.layers[0] : layer;
      if (role === 'high' && lowered || role === 'low' && !lowered ||
          role === 'feather' && headset || (role === 'headset' || role === 'light') && !headset ||
          (role === 'open' || role === 'gaze' || role === 'pupil') && (tense || blinking) ||
          role === 'closed' && (tense || !blinking)) continue;
      const image = this.images.get(file)!;
      if (!image.complete || !image.naturalWidth) continue;
      ctx.save();
      ctx.globalAlpha *= opacity / 255;
      if (role === 'tuft') {
        const pivotX = relaxed ? 729 : 685;
        const pivotY = relaxed ? 362 : 369;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(angle);
        ctx.translate(-pivotX, -pivotY);
      } else if (role === 'gaze' || role === 'pupil') {
        const range = role === 'pupil' ? 1.25 : 1;
        ctx.translate((gx - 0.5) * 12 * range, (gy - 0.5) * 8 * range);
      }
      const frame = role === 'light' && pose.lighting !== 'original'
        ? this.light.frame(image, time, pose.lighting) : image;
      ctx.drawImage(frame, x, y);
      ctx.restore();
    }
    ctx.restore();
  }
}

import type { GamepadLightMode } from './ditaSettings';

type AnimatedLightMode = Exclude<GamepadLightMode, 'original'>;
const TAU = 2 * Math.PI;
const presets = {
  yellow: { period: 3.3, width: 0.38, gain: 0.87, saturation: 0.84 },
  rainbow: { period: 5.2, width: 0.58, gain: 0.65, saturation: 0.62 },
};

function hueChannel(n: number, hue: number, lightness: number, chroma: number): number {
  const k = (n + hue) % 12;
  return 255 * (lightness - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
}

function paint(data: Uint8ClampedArray, offset: number, hue: number, saturation: number, lightness: number): void {
  const step = (((hue % 360) + 360) % 360) / 30;
  const chroma = saturation * Math.min(lightness, 1 - lightness);
  data[offset] = hueChannel(0, step, lightness, chroma);
  data[offset + 1] = hueChannel(8, step, lightness, chroma);
  data[offset + 2] = hueChannel(4, step, lightness, chroma);
}

function wrapAngle(angle: number): number {
  return angle - TAU * Math.round(angle / TAU);
}

export class DitaHeadsetLighting {
  private readonly canvas = document.createElement('canvas');
  private readonly context = this.canvas.getContext('2d', { willReadFrequently: true })!;
  private source: HTMLImageElement | null = null;
  private pixels: ImageData | null = null;
  private ear: { offset: number; y: number }[] = [];
  private ring: { offset: number; angle: number }[] = [];

  private prepare(image: HTMLImageElement): ImageData {
    this.source = image;
    const { naturalWidth: width, naturalHeight: height } = image;
    this.canvas.width = width;
    this.canvas.height = height;
    this.context.drawImage(image, 0, 0);
    const pixels = this.context.getImageData(0, 0, width, height);
    this.ear = [];
    this.ring = [];
    // The ear tip and the earcup are separate regions within the PSD light layer.
    for (let i = 0; i < width * height; i++) {
      const offset = i * 4;
      if (!pixels.data[offset + 3]) continue;
      const x = i % width;
      const y = Math.floor(i / width);
      if (x >= 240 && y < 80) this.ear.push({ offset, y });
      if (x >= 275 && y >= 220) {
        this.ring.push({ offset, angle: Math.fround(Math.atan2((y - 295) / 53, (x - 306) / 23)) });
      }
    }
    this.pixels = pixels;
    return pixels;
  }

  frame(image: HTMLImageElement, time: number, mode: AnimatedLightMode): HTMLCanvasElement {
    const pixels = this.source === image && this.pixels ? this.pixels : this.prepare(image);
    const { width, period, gain, saturation } = presets[mode];
    const rainbow = mode === 'rainbow';
    const phase = (time / period % 1) * TAU + 0.25;
    const hue = rainbow ? 182 + (time / 9.6 % 1) * 360 : 43;
    const earHue = rainbow ? hue + 24 : 47 + 32 * (0.5 - 0.5 * Math.cos(time * TAU / 4.9));
    for (const { offset, y } of this.ear) {
      paint(pixels.data, offset, earHue + (y - 35) * 0.1, saturation, 0.835 - y * 0.00115);
    }
    for (const { offset, angle } of this.ring) {
      const spin = wrapAngle(angle - phase);
      const distance = spin / width;
      const tailDistance = wrapAngle(spin + 0.42) / (width * 1.55);
      const bright = Math.exp(-0.5 * distance ** 2);
      const tail = Math.exp(-0.5 * tailDistance ** 2);
      const sweep = Math.min(1, 0.91 * bright + 0.32 * tail);
      const smooth = sweep * sweep * (3 - 2 * sweep);
      const localHue = rainbow ? hue + 21 * Math.sin(spin) : 43 + 7 * sweep;
      paint(pixels.data, offset, localHue, saturation * (1 - 0.18 * sweep), 0.604 + gain * 0.335 * smooth);
    }
    this.context.putImageData(pixels, 0, 0);
    return this.canvas;
  }
}

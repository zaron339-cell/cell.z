// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import manifest from './assets/chuniaochuang/manifest.json';
import { limitReach } from './ditaFeedback';
import { spriteFrame, spriteLayerVisible, type ChuniaochuangMood } from './chuniaochuangState';

const sources = import.meta.glob<string>('./assets/chuniaochuang/*.png', { eager: true, query: '?url', import: 'default' });
type Point = { x: number; y: number };
export class ChuniaochuangRenderer {
  private images = new Map<string, HTMLImageElement>();
  private handPositions = new Map<string, Point>();
  private previousHandTime: number | null = null;
  constructor(onLoad: () => void) {
    for (const layer of manifest.layers) {
      const image = new Image();
      image.onload = onLoad;
      image.src = sources[`./assets/chuniaochuang/${layer.file}`];
      this.images.set(layer.id, image);
    }
  }
  get ready() { return [...this.images.values()].every(image => image.complete && image.naturalWidth > 0); }
  render(ctx: CanvasRenderingContext2D, pose: {
    center: number; top: number; base: number; time: number; privacy: boolean; asleep: boolean;
    gazeX: number; gazeY: number; left: Point | null; right: Point | null;
    mood: ChuniaochuangMood; lean: number;
  }, phase: 'body' | 'hands' | 'foreground') {
    const { scale, ox, oy } = spriteFrame(pose.center, pose.top, pose.base, pose.time);
    const bodyPivot = { x: ox + 983 * scale, y: oy + 1600 * scale };
    const lean = pose.lean;
    ctx.save(); ctx.translate(bodyPivot.x, bodyPivot.y); ctx.rotate(lean); ctx.translate(-bodyPivot.x, -bodyPivot.y);
    const draw = (id: string) => {
      const layer = manifest.layers.find(layer => layer.id === id)!;
      const image = this.images.get(id);
      if (!image?.complete || !image.naturalWidth) return;
      ctx.save();if(id==='dark-face')ctx.globalAlpha*=.25;
      ctx.drawImage(image, layer.x, layer.y, layer.width, layer.height);ctx.restore();
    };
    if (phase !== 'hands') {
    ctx.save(); ctx.translate(ox, oy); ctx.scale(scale, scale);
    for (const layer of manifest.layers) {
      if (layer.id.endsWith('-hand')) continue;
      if (!spriteLayerVisible(layer.id, pose.mood, pose.time % 4.8 > 4.65)) continue;
      const aboveArms = layer.id !== 'back-hair' && layer.id !== 'body';
      if (aboveArms !== (phase === 'foreground')) continue;
      if (layer.id === 'eyes' || layer.id === 'pupils') {
        const gx = Math.max(0, Math.min(1, pose.gazeX));
        const gy = Math.max(0, Math.min(1, pose.gazeY));
        ctx.save(); ctx.translate((gx - 0.5) * 34, (gy - 0.5) * 22); draw(layer.id); ctx.restore();
      } else draw(layer.id);
    }
    ctx.restore();
    ctx.restore();
    return;
    }
    // PSD names use the character's own left/right; screen-left is their right hand.
    const dt = this.previousHandTime === null ? 1 : Math.max(0, Math.min(0.1, pose.time - this.previousHandTime));
    this.previousHandTime = pose.time;
    const hand = (id: string, pivot: Point, tip: Point, target: Point | null) => {
      const shoulder = { x: ox + pivot.x * scale, y: oy + pivot.y * scale };
      const rest = { x: ox + tip.x * scale, y: oy + tip.y * scale };
      const maxReach = Math.hypot(tip.x - pivot.x, tip.y - pivot.y) * scale * 1.95;
      const worldTarget = pose.privacy || pose.asleep ? rest : target ?? rest;
      // Undo body lean for the hand goal, so the outer transform keeps the palm on the desk.
      const dx = worldTarget.x - bodyPivot.x, dy = worldTarget.y - bodyPivot.y;
      const desired = pose.privacy || pose.asleep ? rest : {
        x: bodyPivot.x + dx * Math.cos(lean) + dy * Math.sin(lean),
        y: bodyPivot.y - dx * Math.sin(lean) + dy * Math.cos(lean),
      };
      const previous = this.handPositions.get(id) ?? desired;
      const blend = 1 - Math.exp(-22 * dt);
      const to = limitReach(shoulder, {
        x: previous.x + (desired.x - previous.x) * blend,
        y: previous.y + (desired.y - previous.y) * blend,
      }, maxReach);
      this.handPositions.set(id, to);
      const sourceAngle = Math.atan2(tip.y - pivot.y, tip.x - pivot.x);
      const targetAngle = Math.atan2(to.y - shoulder.y, to.x - shoulder.x);
      const stretch = Math.hypot(to.x - shoulder.x, to.y - shoulder.y) / Math.hypot(tip.x - pivot.x, tip.y - pivot.y);
      ctx.save(); ctx.translate(shoulder.x, shoulder.y); ctx.rotate(targetAngle);
      ctx.scale(stretch, scale); ctx.rotate(-sourceAngle); ctx.translate(-pivot.x, -pivot.y);
      draw(id); ctx.restore();
    };
    hand('right-hand', { x: 810, y: 1235 }, { x: 535, y: 1370 }, pose.left);
    hand('left-hand', { x: 1110, y: 1240 }, { x: 1390, y: 1420 }, pose.right);
    ctx.restore();
  }
  drawPetCursor(ctx: CanvasRenderingContext2D, point: Point) {
    const image = this.images.get('pet-hand');
    if (!image?.complete || !image.naturalWidth) return;
    ctx.drawImage(image, point.x - 9, point.y - 9, 55, 55 * image.naturalHeight / image.naturalWidth);
  }
}

// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
export type ChuniaochuangMood = 'normal' | 'happy' | 'angry' | 'sleep' | 'privacy';
type HeadCenter = { x: number; y: number; rx: number; ry: number };

function crossesHeadCenter(from: { x: number; y: number }, to: { x: number; y: number }, center: HeadCenter) {
  const x = (from.x - center.x) / center.rx, y = (from.y - center.y) / center.ry;
  const dx = (to.x - from.x) / center.rx, dy = (to.y - from.y) / center.ry;
  const t = Math.max(0, Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy)));
  return (x + t * dx) ** 2 + (y + t * dy) ** 2 <= 1;
}

export class ChuniaochuangState {
  overHead = false;
  cursor = { x: -1, y: -1 };
  private petUntil = -Infinity;
  private angryUntil = -Infinity;
  private clicks: number[] = [];
  private strokeOrigin = { x: 0, y: 0 };
  private strokeDirection: { x: number; y: number } | null = null;
  private strokePeak = { x: 0, y: 0 };
  private strokeCrossedCenter = false;
  private reversalCrossedCenter = false;
  private previousStrokeCrossedCenter = false;
  private lastMoveAt = -Infinity;
  move(x: number, y: number, overHead: boolean, now: number, center?: HeadCenter) {
    const distance = Math.hypot(x - this.cursor.x, y - this.cursor.y);
    if (!overHead) this.petUntil = -Infinity;
    if (!overHead || !this.overHead || now - this.lastMoveAt > 600) {
      this.strokeOrigin = { x, y };
      this.strokeDirection = null;
      this.strokePeak = { x, y };
      this.strokeCrossedCenter = false;
      this.reversalCrossedCenter = false;
      this.previousStrokeCrossedCenter = false;
    } else if (distance > 0.5) {
      const crossedCenter = !center || crossesHeadCenter(this.cursor, { x, y }, center);
      if (!this.strokeDirection) {
        this.strokeCrossedCenter ||= crossedCenter;
        const dx = x - this.strokeOrigin.x, dy = y - this.strokeOrigin.y;
        const travel = Math.hypot(dx, dy);
        if (travel >= 12) {
          this.strokeDirection = { x: dx / travel, y: dy / travel };
          this.strokePeak = { x, y };
        }
      } else {
        const direction = this.strokeDirection;
        const along = (x - this.strokePeak.x) * direction.x + (y - this.strokePeak.y) * direction.y;
        if (along >= 0) {
          this.strokeCrossedCenter ||= crossedCenter;
          this.reversalCrossedCenter = false;
          this.strokePeak = { x, y };
        } else {
          this.reversalCrossedCenter ||= crossedCenter;
          if (along <= -12) {
            this.previousStrokeCrossedCenter = this.strokeCrossedCenter;
            this.strokeCrossedCenter = this.reversalCrossedCenter;
            this.reversalCrossedCenter = false;
            this.strokeDirection = { x: -direction.x, y: -direction.y };
            this.strokePeak = { x, y };
          }
        }
      }
      if (this.previousStrokeCrossedCenter && this.strokeCrossedCenter) {
        this.petUntil = now + 700;
        this.previousStrokeCrossedCenter = false;
      }
    }
    this.cursor = { x, y }; this.overHead = overHead;
    this.lastMoveAt = now;
  }
  isPetting(now: number) { return this.overHead && now < this.petUntil && now >= this.angryUntil; }
  click(button: string, now: number) {
    if (!this.overHead || button !== 'left') return;
    this.clicks = this.clicks.filter(t => now - t <= 1200);
    this.clicks.push(now);
    if (this.clicks.length >= 5) { this.angryUntil = now + 4000; this.clicks = []; this.petUntil = -Infinity; }
  }
  mood(now: number, privacy: boolean, sleeping: boolean): ChuniaochuangMood {
    if (privacy) return 'privacy';
    if (now < this.angryUntil) return 'angry';
    if (now < this.petUntil) return 'happy';
    if (sleeping) return 'sleep';
    return 'normal';
  }
}
export function spriteFrame(center: number, top: number, base: number, time: number) {
  const scale = (base - top) / 1733;
  return { scale, ox: center - 1079 * scale, oy: base - 1839 * scale + Math.sin(time * 2) * 0.65 };
}
export function spriteLayerVisible(id: string, mood: ChuniaochuangMood, blinking: boolean) {
  const closed = mood !== 'normal' || blinking;
  if (['eyes','pupils','lids'].includes(id)) return !closed;
  if (id === 'closed-eyes') return closed;
  if (id === 'mouth') return mood !== 'angry';
  if (id === 'unhappy-mouth' || id === 'dark-face' || id === 'angry-icon') return mood === 'angry';
  if (id === 'blush' || id === 'relaxed-icon') return mood === 'happy';
  if (id === 'sleep-icon') return mood === 'sleep';
  return !['pet-hand','open-mouth','surprise-icon'].includes(id);
}

// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
export interface Flight { x: number; y: number; drift: number; rise: number; straight?: boolean }
export function createFlight(x: number, y: number, random = Math.random): Flight {
  return { x, y, drift: (random() < 0.5 ? -1 : 1) * (8 + random() * 14), rise: 45 + random() * 25 };
}
export function sampleFlight(f: Flight, progress: number) {
  const t = Math.max(0, Math.min(1, progress));
  const horizontalProgress = f.straight ? t : 0.25 * t + 0.75 * t * t;
  return { x: f.x + f.drift * horizontalProgress, y: f.y - f.rise * t, alpha: (1 - t) ** 1.2 };
}
export function mouseLabel(button: string): string | null {
  return ({ left: '左键', right: '右键', middle: '中键', side1: '侧键1', side2: '侧键2' } as Record<string, string>)[button] ?? null;
}
export function hasTail(id: string): boolean { return id !== 'dita' && id !== 'chuniaochuang'; }
export function limitReach(origin: { x: number; y: number }, target: { x: number; y: number }, maximum: number) {
  const dx = target.x - origin.x, dy = target.y - origin.y;
  const distance = Math.hypot(dx, dy);
  const factor = distance > maximum ? maximum / distance : 1;
  return { x: origin.x + dx * factor, y: origin.y + dy * factor };
}

// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
export type DitaHandMode = 'idle' | 'ready' | 'keyboard' | 'mouse';
export function ditaLeftHandVariant(keyX: number | null, keyboardCenter: number, keyboardWidth: number): 'near' | 'far' {
  return keyX !== null && keyX > keyboardCenter - keyboardWidth * 0.12 ? 'far' : 'near';
}
export function ditaHandMode(now: number, lastKey: number, lastMouse: number, keyHeld: boolean, mouseHeld: boolean): DitaHandMode {
  if (!keyHeld && now-lastKey>=2000) return 'idle';
  if (mouseHeld || now - lastMouse < 1200) return 'mouse';
  if (keyHeld || now - lastKey < 150) return 'keyboard';
  return 'ready';
}

// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
export type GamepadLightMode = 'original' | 'yellow' | 'rainbow';

export function gamepadLightMode(settings: DitaSettings): GamepadLightMode {
  return settings.gamepadLightMode ?? (settings.gamepadRgb ? 'rainbow' : 'yellow');
}

export interface DitaSettings {
  restEyeFollowPercent?: number;
  showKeyLabels?: boolean;
  manualPrivacy?: boolean;
  gamepadHeadset?: boolean;
  gamepadRgb?: boolean;
  gamepadLightMode?: GamepadLightMode | null;
  showGamepadDiagram?: boolean;
  showDesktopGamepadDiagram?: boolean;
  desktopGamepadOnly?: boolean;
  gamepadDiagramLocked?: boolean;
  gamepadShellColor?: string | null;
  gamepadPressedColor?: string | null;
  mouseSoundEnabled?: boolean;
  keyboardTone?: string;
  mouseTone?: string;
  keyboardVolume?: number;
  mouseVolume?: number;
}
export const ditaSkin = { id: 'dita', name: 'dita', builtin: true, furColor: '#141314', eyeColorTop: '#c8f538' };
export const chuniaochuangSkin = { ...ditaSkin, id: 'chuniaochuang', name: '初鸟创', accentColor: '#cb92bd' };
export function volume(value: number | undefined): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value!)) : 0.5;
}

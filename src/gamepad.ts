export type GamepadFamily = 'xbox' | 'playstation' | 'nintendo' | 'generic';
export type GamepadPreference = 'auto' | GamepadFamily;

export interface GamepadSample {
  key: string;
  device: string;
  buttons: readonly boolean[];
  axes: readonly number[];
  standard: boolean;
}

export const gamepadButtonLabels: Record<GamepadFamily, readonly string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Xbox'],
  playstation: ['×', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS'],
  nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→', 'Home'],
  generic: ['#1', '#2', '#3', '#4', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'LS', 'RS', '↑', '↓', '←', '→', 'Home'],
};

const stickDirections = ['L←', 'L→', 'L↑', 'L↓', 'R←', 'R→', 'R↑', 'R↓'];

export function gamepadFamily(device: string): GamepadFamily {
  if (/\b(?:054c|dualsense|dualshock|playstation)\b/i.test(device)) return 'playstation';
  if (/\b(?:057e|nintendo|joy[ -]?con|switch)\b/i.test(device)) return 'nintendo';
  if (/\b(?:045e|xbox|xinput|x-box)\b/i.test(device)) return 'xbox';
  return 'generic';
}

export class InputDeviceMode {
  private usingGamepad = false;
  private gamepadHeld = false;
  private lastGamepadActivity = -Infinity;

  get current(): 'keyboard' | 'gamepad' {
    return this.usingGamepad ? 'gamepad' : 'keyboard';
  }

  gamepad(active: boolean, now: number): void {
    if (active || this.gamepadHeld) this.lastGamepadActivity = now;
    this.gamepadHeld = active;
    if (active) this.usingGamepad = true;
  }

  keyboard(repeat: boolean, now: number, injected = false): boolean {
    if (!this.usingGamepad) return true;
    if (repeat || injected || this.gamepadHeld || now - this.lastGamepadActivity < 180) return false;
    this.usingGamepad = false;
    return true;
  }
}

export interface GamepadDiagramState {
  family: GamepadFamily;
  detectedFamily: GamepadFamily;
  buttons: readonly boolean[];
  axes: readonly number[];
}

const neutralDiagram: GamepadDiagramState = { family: 'generic', detectedFamily: 'generic', buttons: [], axes: [] };

export function desktopGamepadDiagram(state: GamepadDiagramState | null, gamepadMode: boolean,
    diagramOnly: boolean, showDiagram: boolean, preference: GamepadPreference): GamepadDiagramState | null {
  if (!diagramOnly && (!showDiagram || !gamepadMode || !state)) return null;
  const current = state ?? neutralDiagram;
  return { ...current, family: preference === 'auto' ? current.detectedFamily : preference };
}

const relaxAfterMs = 3500;
const burstWindowMs = 750;
const pairedPressMs = 45;
const tenseHoldMs = 650;
const armFrameMs = 120;

export class DitaGamepadPose {
  private device: string | undefined;
  private buttons: readonly boolean[] = [];
  private lastPressAt = -Infinity;
  private loweredAt = -Infinity;
  private tenseAt = -Infinity;
  private tenseUntil = -Infinity;
  private relaxed = false;
  private rounds: { at: number; count: number }[] = [];

  reset(now: number): void {
    this.device = undefined;
    this.buttons = [];
    this.lastPressAt = now;
    this.loweredAt = -Infinity;
    this.tenseAt = -Infinity;
    this.tenseUntil = -Infinity;
    this.relaxed = false;
    this.rounds = [];
  }

  update(device: string | undefined, buttons: readonly boolean[], now: number): boolean {
    if (this.lastPressAt === -Infinity || (device !== undefined && device !== this.device)) this.reset(now);
    const wasRelaxed = this.expression(now) === 'relaxed';
    this.device = device;
    const pressed = buttons.flatMap((down, index) => down && !this.buttons[index] ? [index] : []);
    this.buttons = [...buttons];
    const relevant = wasRelaxed ? pressed.filter(index => index > 1) : pressed;
    this.relaxed = wasRelaxed && relevant.length === 0;
    if (relevant.length === 0) return false;

    this.lastPressAt = now;
    const movesArms = relevant.some(index => index !== 6 && index !== 7);
    if (movesArms) this.loweredAt = now;
    this.rounds = this.rounds.filter(round => now - round.at <= burstWindowMs);
    const previous = this.rounds.at(-1);
    if (previous && now - previous.at <= pairedPressMs) previous.count += relevant.length;
    else this.rounds.push({ at: now, count: relevant.length });
    const frequent = this.rounds.length >= 6 ||
      (this.rounds.length >= 5 && this.rounds.reduce((count, round) => count + round.count, 0) >= 8);
    if (frequent) {
      if (now >= this.tenseUntil) this.tenseAt = now;
      this.tenseUntil = now + tenseHoldMs;
    }
    return movesArms;
  }

  expression(now: number): 'normal' | 'tense' | 'relaxed' {
    if (now < this.tenseUntil) return 'tense';
    return this.relaxed || (now - this.lastPressAt >= relaxAfterMs &&
      Number.isFinite(this.lastPressAt) && !this.buttons.some(Boolean)) ? 'relaxed' : 'normal';
  }

  lowered(now: number): boolean {
    switch (this.expression(now)) {
      case 'relaxed': return false;
      case 'tense': return Math.floor((now - this.tenseAt) / armFrameMs) % 2 === 0;
      default: return now - this.loweredAt < armFrameMs;
    }
  }
}

export class GamepadFeedback {
  private held = new Map<string, Set<string>>();
  private selectedKey: string | undefined;
  diagram: GamepadDiagramState | null = null;
  active = false;
  posePressed = false;
  poseInput: GamepadSample | undefined;

  update(samples: readonly GamepadSample[], preference: GamepadPreference, show = true): string[] {
    const next = new Map<string, Set<string>>();
    const pressed: string[] = [];
    let lastActive: GamepadSample | undefined;
    this.posePressed = false;

    for (const sample of samples) {
      const previous = this.held.get(sample.key);
      const current = new Set<string>();
      next.set(sample.key, current);
      const family = preference === 'auto' ? gamepadFamily(sample.device) : preference;
      const mark = (control: string, label?: string) => {
        current.add(control);
        if (!previous?.has(control)) {
          if (sample.standard) lastActive = sample;
          if (show && label !== undefined) pressed.push(label);
        }
      };

      sample.buttons.forEach((down, index) => {
        if (!down) return;
        const label = sample.standard ? gamepadButtonLabels[family][index] : undefined;
        const control = `button-${index}`;
        if (sample.standard && index !== 6 && index !== 7 && !previous?.has(control)) {
          this.posePressed = true;
        }
        mark(control, label ?? `#${index + 1}`);
      });

      if (sample.standard) {
        stickDirections.forEach((label, index) => {
          const axis = sample.axes[Math.floor(index / 2)] ?? 0;
          const value = index % 2 === 0 ? -axis : axis;
          if (value >= (previous?.has(label) ? 0.18 : 0.24)) mark(label);
        });
      }
    }

    this.held = next;
    this.active = Array.from(next.values()).some(controls => controls.size > 0);
    const selected = lastActive ??
      samples.find(sample => sample.standard && sample.key === this.selectedKey) ??
      samples.find(sample => sample.standard);
    this.selectedKey = selected?.key;
    this.poseInput = selected;
    this.diagram = selected ? {
      detectedFamily: gamepadFamily(selected.device),
      family: preference === 'auto' ? gamepadFamily(selected.device) : preference,
      buttons: selected.buttons,
      axes: Array.from({ length: 4 }, (_, index) => {
        const axis = selected.axes[index];
        return Number.isFinite(axis) ? Math.max(-1, Math.min(1, axis)) : 0;
      }),
    } : null;
    return pressed;
  }
}

export function browserGamepadSamples(): GamepadSample[] {
  let pads: (Gamepad | null)[] = [];
  try {
    pads = Array.from(navigator.getGamepads?.() ?? []);
  } catch {
    // A webview may block access to the Gamepad API.
  }
  return pads.flatMap(pad => pad?.connected ? [{
    key: `web-${pad.index}-${pad.id}`,
    device: pad.id,
    buttons: pad.buttons.map(button => button.pressed),
    axes: pad.axes,
    standard: pad.mapping === 'standard',
  }] : []);
}

// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { KuroCatEngine as CatEngine } from './catEngine';
import { KuroCatEngine3D as CatEngine3D } from './catEngine3d';
import { ditaSkin, chuniaochuangSkin, type GamepadLightMode } from './ditaSettings';
import { inputAudio, populateAudioOptions } from './inputAudio';
import { browserGamepadSamples, GamepadFeedback, type GamepadPreference, type GamepadSample } from './gamepad';
import { GamepadDiagram } from './gamepadDiagram';

const canvas = document.querySelector<HTMLCanvasElement>('#pet')!;
const two = new CatEngine(canvas, { embedded: true });
let three: CatEngine3D | null = null;
let engine: CatEngine | CatEngine3D = two;
const input = (id: string) => document.getElementById(id) as HTMLInputElement;
const select = (id: string) => document.getElementById(id) as HTMLSelectElement;
let mode = '2d';
populateAudioOptions(select('keyboardTone'),'keyboard');
populateAudioOptions(select('mouseTone'),'mouse');
const controls = ['character','mode','bubbles','labels','keyboardEnabled','keyboardTone','keyboardVolume','mouseEnabled','mouseTone','mouseVolume','privacy','gamepadType','gamepadHeadset','gamepadLightMode','showGamepadDiagram','gamepadDiagramLocked','gamepadShellColor','gamepadPressedColor'];
try {
  const saved = JSON.parse(localStorage.getItem('dita-preview') || '{}');
  if (!saved.gamepadLightMode && saved.gamepadRgb === 'rgb') saved.gamepadLightMode = 'rainbow';
  for (const id of controls) {
    const el = input(id);
    if (!(id in saved)) continue;
    if (el.type === 'checkbox') el.checked = Boolean(saved[id]); else el.value = saved[id];
  }
} catch { /* A blocked storage API must not stop rendering. */ }
const requestedCharacter = new URLSearchParams(location.search).get('character');
if (requestedCharacter === 'chuniaochuang' || requestedCharacter === 'dita') select('character').value = requestedCharacter;
function apply() {
  if(!select('keyboardTone').value)select('keyboardTone').selectedIndex=0;
  if(!select('mouseTone').value)select('mouseTone').selectedIndex=0;
  const sprite = ['dita','chuniaochuang'].includes(select('character').value);
  if (sprite) select('mode').value = '2d';
  select('mode').disabled = sprite;
  if (select('mode').value !== mode) {
    engine.stop();
    // Canvas context types cannot be switched; give the alternate renderer its own canvas.
    let target = document.querySelector<HTMLCanvasElement>('#pet3d');
    if (!target) { target = document.createElement('canvas'); target.id = 'pet3d'; canvas.after(target); }
    if (select('mode').value === '3d') { three ??= new CatEngine3D(target, { embedded: true }); engine = three; }
    else engine = two;
    mode = select('mode').value;
    canvas.hidden = mode === '3d'; target.hidden = mode !== '3d';
    canvas.style.display = canvas.hidden ? 'none' : 'block'; target.style.display = target.hidden ? 'none' : 'block';
    engine.resize(); engine.start();
  }
  const id = select('character').value;
  const skin = id === 'chuniaochuang' ? chuniaochuangSkin : { ...ditaSkin, id, name: id };
  document.querySelector('h1')!.textContent = skin.name;
  document.querySelector('.tag')!.textContent = sprite ? 'PSD 分层角色 · 2D' : '原版黑猫';
  two.setCatAppearance(id, skin); three?.setCatSkin(skin);
  two.showKeyLabels = input('labels').checked; three?.setKeyLabels(input('labels').checked);
  engine.showKeyBubbles = input('bubbles').checked;
  engine.setPrivacyMode(input('privacy').checked);
  select('gamepadLightMode').disabled = !input('gamepadHeadset').checked;
  two.setGamepadAppearance(input('gamepadHeadset').checked, select('gamepadLightMode').value as GamepadLightMode);
  inputAudio.settings = {
    typingSoundEnabled: input('keyboardEnabled').checked, mouseSoundEnabled: input('mouseEnabled').checked,
    keyboardTone: select('keyboardTone').value, mouseTone: select('mouseTone').value,
    keyboardVolume: +input('keyboardVolume').value, mouseVolume: +input('mouseVolume').value,
  };
  inputAudio.muted = input('privacy').checked;
  const saved: Record<string, string | boolean> = {};
  for (const key of controls) { const el = input(key); saved[key] = el.type === 'checkbox' ? el.checked : el.value; }
  try { localStorage.setItem('dita-preview', JSON.stringify(saved)); } catch { /* optional */ }
}
for (const id of controls) input(id).addEventListener('change', apply);
two.resize(); two.start(); apply();
window.addEventListener('resize', () => engine.resize());
function vk(ev: KeyboardEvent) {
  if (/^Key[A-Z]$/.test(ev.code)) return ev.code.charCodeAt(3);
  if (/^Digit[0-9]$/.test(ev.code)) return ev.code.charCodeAt(5);
  return ({ Space: 32, Enter: 13, Escape: 27, Backspace: 8, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, ShiftLeft: 160, ShiftRight: 161, ControlLeft: 162, ControlRight: 163 } as Record<string,number>)[ev.code];
}
const held = new Set<number>();
window.addEventListener('keydown', ev => {
  if ((ev.target as Element).closest('input, select, textarea, [data-pad-control]')) return;
  const key = vk(ev); if (!key || !two.acceptKeyboardInput(ev.repeat)) return;
  three?.setGamepadMode(two.gamepadMode);
  held.add(key); engine.onKeyDown(key, ev.repeat);
  if (!ev.repeat) inputAudio.play('keyboard',false,key);
});
window.addEventListener('keyup', ev => { const key = vk(ev); if (key) { held.delete(key); engine.onKeyUp(key); } });
window.addEventListener('blur', () => { for (const key of held) engine.onKeyUp(key); held.clear(); });
function press(button: string) {
  engine.onMouseDown(button);
  if (['left','right','middle'].includes(button)) inputAudio.play('mouse',false,button);
  window.setTimeout(() => engine.onMouseUp(button), 120);
}
document.querySelectorAll<HTMLButtonElement>('[data-button]').forEach(btn => btn.addEventListener('click', () => press(btn.dataset.button!)));
document.querySelectorAll<HTMLButtonElement>('[data-preview]').forEach(btn => btn.addEventListener('click', () => inputAudio.play(btn.dataset.preview as 'keyboard' | 'mouse', true)));
window.addEventListener('pointermove', ev => engine.onGlobalMouseMove(ev.clientX / innerWidth, ev.clientY / innerHeight));
for (const target of [document.querySelector('.stage')!]) {
  target.addEventListener('mousedown', ev => {
    if ((ev as MouseEvent).target instanceof HTMLButtonElement) return;
    const button = ['left','middle','right','side1','side2'][(ev as MouseEvent).button];
    if (button) press(button);
  });
}
document.querySelector('.stage')!.addEventListener('contextmenu', ev => ev.preventDefault());
let demoTimer: number | null = null;
function demo() {
  if (demoTimer !== null) return;
  let i = 0;
  const keys = [65,83,68,70,74,75,76,13,32,81,69,82];
  demoTimer = window.setInterval(() => {
    const key = keys[i++ % keys.length];
    if (two.acceptKeyboardInput(false)) {
      three?.setGamepadMode(two.gamepadMode);
      engine.onKeyDown(key, false);
      inputAudio.play('keyboard', false, key);
      window.setTimeout(() => engine.onKeyUp(key), 80);
    }
    if (i === 24) { window.clearInterval(demoTimer!); demoTimer = null; }
  }, 170);
}
document.getElementById('demo')!.addEventListener('click', demo);
if (new URLSearchParams(location.search).has('demo')) window.setTimeout(demo, 800);
// Read-only inspection hooks for browser validation; no input history is stored.
Object.assign(window, { ditaPreview: { get engine() { return engine; }, apply } });

document.querySelector('.stage')!.addEventListener('wheel', event => {
  const ev = event as WheelEvent;
  engine.onMouseWheel(-ev.deltaY);
  inputAudio.play('mouse',false,ev.deltaY<0?'MouseWheelUp':'MouseWheelDown');
  ev.preventDefault();
}, { passive: false });
document.querySelectorAll<HTMLButtonElement>('[data-wheel]').forEach(btn => btn.addEventListener('click', () => { const delta=Number(btn.dataset.wheel); engine.onMouseWheel(delta); inputAudio.play('mouse',false,delta>0?'MouseWheelUp':'MouseWheelDown'); }));

window.addEventListener('pointermove', ev => {
  if (engine !== two) return;
  const rect = canvas.getBoundingClientRect();
  if (ev.clientX < rect.left || ev.clientX > rect.right || ev.clientY < rect.top || ev.clientY > rect.bottom) {
    two.onWindowCursor(-1, -1, false); return;
  }
  const point = two.clientToLogical(ev.clientX, ev.clientY);
  if (!point) return;
  const { w, h } = two.getLogicalSize();
  two.onWindowCursor(point.x / w, point.y / h, two.hitTestCatZoneLogical(point.x, point.y) === 'head');
});
window.addEventListener('blur', () => { if (engine === two) two.onWindowCursor(-1, -1, false); });

const diagramRoot = document.querySelector<HTMLElement>('#preview-gamepad')!;
const diagram = new GamepadDiagram(diagramRoot, true);
const floatingDiagram = document.querySelector<HTMLElement>('#preview-stage-gamepad')!;
const diagramStage = floatingDiagram.parentElement!;
const stageDiagram = new GamepadDiagram(floatingDiagram);
let previewPosition: { x: number; y: number } | null = null;
let diagramDrag: { pointer: number; x: number; y: number } | null = null;

try {
  const saved = JSON.parse(localStorage.getItem('dita-preview-diagram-position') || 'null');
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) previewPosition = saved;
} catch { /* Storage is optional in the preview. */ }

function placePreviewDiagram(x: number, y: number) {
  x = Math.max(0, Math.min(x, diagramStage.clientWidth - floatingDiagram.offsetWidth));
  y = Math.max(0, Math.min(y, diagramStage.clientHeight - floatingDiagram.offsetHeight));
  const { style } = floatingDiagram;
  style.left = `${x}px`;
  style.top = `${y}px`;
  style.right = 'auto';
  style.bottom = 'auto';
  previewPosition = { x, y };
}

floatingDiagram.addEventListener('pointerdown', event => {
  if (event.button !== 0 || input('gamepadDiagramLocked').checked) return;
  event.preventDefault();
  event.stopPropagation();
  diagramDrag = {
    pointer: event.pointerId, x: event.clientX - floatingDiagram.offsetLeft,
    y: event.clientY - floatingDiagram.offsetTop,
  };
  floatingDiagram.setPointerCapture(event.pointerId);
});
floatingDiagram.addEventListener('pointermove', event => {
  if (diagramDrag?.pointer === event.pointerId && !input('gamepadDiagramLocked').checked) {
    placePreviewDiagram(event.clientX - diagramDrag.x, event.clientY - diagramDrag.y);
  }
});
floatingDiagram.addEventListener('mousedown', event => event.stopPropagation());
floatingDiagram.addEventListener('lostpointercapture', () => {
  diagramDrag = null;
  try {
    if (previewPosition) localStorage.setItem('dita-preview-diagram-position', JSON.stringify(previewPosition));
  } catch { /* Storage is optional in the preview. */ }
});
window.addEventListener('resize', () => {
  if (previewPosition && !floatingDiagram.hidden) placePreviewDiagram(previewPosition.x, previewPosition.y);
});
const physicalFeedback = new GamepadFeedback();
const demoFeedback = new GamepadFeedback();
let poseFeedback = demoFeedback;
const pointerButtons = new Map<number, number>();
const keyboardButtons = new Set<number>();
let demoButtons: number[] = [];
let demoAxes: number[] = [];
let demoStep = -1;

function renderGamepadPreview() {
  const preference = select('gamepadType').value as GamepadPreference;
  const privacy = input('privacy').checked;
  const showBubbles = !privacy && input('bubbles').checked;
  const virtual = pointerButtons.size > 0 || keyboardButtons.size > 0 || demoStep >= 0;
  const physical = physicalFeedback.update(browserGamepadSamples(), preference, showBubbles);
  const family = preference === 'auto' ? physicalFeedback.diagram?.family ?? 'xbox' : preference;
  const heldButtons = new Set([...pointerButtons.values(), ...keyboardButtons, ...demoButtons]);
  const sample: GamepadSample = {
    key: 'preview',
    device: 'Xbox',
    standard: true,
    axes: privacy ? [] : demoAxes,
    buttons: Array.from({ length: 17 }, (_, index) => !privacy && heldButtons.has(index)),
  };
  const simulated = demoFeedback.update([sample], family, showBubbles);
  const state = !privacy && !virtual && physicalFeedback.diagram
    ? physicalFeedback.diagram
    : demoFeedback.diagram;
  if (virtual) poseFeedback = demoFeedback;
  else if (physicalFeedback.active || !poseFeedback.poseInput) poseFeedback = physicalFeedback;
  two.trackGamepad(physicalFeedback.active || demoFeedback.active, poseFeedback.poseInput);
  three?.setGamepadMode(two.gamepadMode);
  const colors = {
    gamepadShellColor: select('gamepadShellColor').value,
    gamepadPressedColor: select('gamepadPressedColor').value,
  };
  diagram.setColors(colors);
  stageDiagram.setColors(colors);
  floatingDiagram.dataset.locked = String(input('gamepadDiagramLocked').checked);
  diagram.render(state);
  const wasHidden = floatingDiagram.hidden;
  stageDiagram.render(two.gamepadMode && !privacy && input('showGamepadDiagram').checked ? state : null);
  if (wasHidden && !floatingDiagram.hidden && previewPosition) {
    placePreviewDiagram(previewPosition.x, previewPosition.y);
  }
  engine.onGamepadPresses([...physical, ...simulated]);
}

function previewControl(event: Event): number | undefined {
  const control = (event.target as Element).closest<SVGGElement>('[data-pad-control]');
  return control ? Number(control.dataset.padControl) : undefined;
}

diagramRoot.addEventListener('pointerdown', event => {
  const button = previewControl(event);
  if (button === undefined || event.button !== 0) return;
  pointerButtons.set(event.pointerId, button);
  diagramRoot.setPointerCapture(event.pointerId);
  renderGamepadPreview();
});
const releasePointer = (event: PointerEvent) => {
  if (pointerButtons.delete(event.pointerId)) renderGamepadPreview();
};
diagramRoot.addEventListener('pointerup', releasePointer);
diagramRoot.addEventListener('pointercancel', releasePointer);
diagramRoot.addEventListener('lostpointercapture', releasePointer);
diagramRoot.addEventListener('keydown', event => {
  const button = previewControl(event);
  if (button === undefined || !['Enter', ' '].includes(event.key)) return;
  event.preventDefault();
  keyboardButtons.add(button);
  renderGamepadPreview();
});
diagramRoot.addEventListener('keyup', event => {
  const button = previewControl(event);
  if (button === undefined || !['Enter', ' '].includes(event.key)) return;
  event.preventDefault();
  keyboardButtons.delete(button);
  renderGamepadPreview();
});
diagramRoot.addEventListener('focusout', () => keyboardButtons.clear());
window.addEventListener('blur', () => {
  pointerButtons.clear();
  keyboardButtons.clear();
});

const gamepadDemo = document.querySelector<HTMLButtonElement>('#gamepad-demo')!;
const demoSequence = [
  { buttons: [0, 4], axes: [] },
  { buttons: [6], axes: [-0.8, 0.45] },
  { buttons: [12, 15], axes: [] },
  { buttons: [2, 7], axes: [0, 0, 0.78, -0.56] },
];

gamepadDemo.addEventListener('click', () => {
  if (demoStep >= 0) return;
  gamepadDemo.disabled = true;
  demoStep = 0;
  const advance = () => {
    const sample = demoSequence[demoStep];
    if (!sample) {
      demoStep = -1;
      gamepadDemo.disabled = false;
      return;
    }
    demoButtons = sample.buttons;
    demoAxes = sample.axes;
    renderGamepadPreview();
    setTimeout(() => {
      demoButtons = [];
      demoAxes = [];
      renderGamepadPreview();
      demoStep += 1;
      setTimeout(advance, 160);
    }, 440);
  };
  advance();
});
renderGamepadPreview();
setInterval(renderGamepadPreview, 16);

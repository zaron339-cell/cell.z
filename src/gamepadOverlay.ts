import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import type { DitaSettings } from './ditaSettings';
import type { GamepadDiagramState } from './gamepad';
import { GamepadDiagram } from './gamepadDiagram';

type DiagramFrame = Pick<DitaSettings, 'gamepadShellColor' | 'gamepadPressedColor'> & {
  state: GamepadDiagramState;
};

const root = document.querySelector<HTMLElement>('#gamepad-overlay')!;
const diagram = new GamepadDiagram(root);
const desktop = getCurrentWindow();

function draw(frame: DiagramFrame | null) {
  if (frame) diagram.setColors(frame);
  diagram.render(frame?.state ?? null);
}

async function setup() {
  let receivedFrame = false;
  await listen<DiagramFrame>('kuro-gamepad-diagram', ({ payload }) => {
    receivedFrame = true;
    draw(payload);
  });
  const initial = await invoke<DiagramFrame | null>('get_gamepad_diagram');
  if (!receivedFrame) draw(initial);

  let saveTimer = 0;
  await desktop.onMoved(() => {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      void invoke('save_gamepad_diagram_position').catch(console.error);
    }, 200);
  });
  root.addEventListener('mousedown', (event) => {
    if (event.button === 0) void desktop.startDragging().catch(console.error);
  });
}

void setup().catch(console.error);

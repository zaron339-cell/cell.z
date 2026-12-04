// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import assert from 'node:assert/strict';
import { baseURL, launchBrowser } from './helpers/browser.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.clock.install();
  await page.addInitScript(() => {
    window.EventSource = class extends EventTarget {
      constructor(url) {
        super();
        if (url === '/obs/events') window.obsEvents = this;
      }
    };
  });
  await page.goto(`${baseURL}/obs.html`);
  await page.waitForFunction(() => window.obsEvents);
  const send = (name, data) => page.evaluate(({ name, data }) => {
    window.obsEvents.dispatchEvent(new MessageEvent(name, { data: JSON.stringify(data) }));
  }, { name, data });

  const diagram = page.locator('#obs-gamepad');
  assert.equal(await diagram.isVisible(), false);
  const sample = { key: 'test-pad', device: 'Xbox', standard: true, buttons: [true], axes: [0, 0, 0, 0] };
  await send('state', { settings: { catBreed: 'dita', showKeyBubbles: false }, gamepads: [sample] });
  await diagram.waitFor();
  assert.equal(await diagram.locator('[data-pad-control="0"]').evaluate(el => el.classList.contains('is-pressed')), true);

  await send('gamepads', [{ ...sample, buttons: [false], axes: [0.5, 0, 0, 0] }]);
  assert.equal(await diagram.locator('[data-pad-control="0"]').evaluate(el => el.classList.contains('is-pressed')), false);
  assert.equal(await diagram.locator('[data-pad-stick="0"]').evaluate(el => el.style.transform), 'translate(5px, 0px)');

  await send('settings', { showGamepadDiagram: false });
  assert.equal(await diagram.isVisible(), false);
  await send('settings', { showGamepadDiagram: true, gamepadShellColor: 'sand' });
  await diagram.waitFor();
  assert.equal(await diagram.getAttribute('data-shell'), 'sand');
  await send('settings', { showDesktopGamepadDiagram: false, obsEnabled: true, obsHidePet: true });
  assert.equal(await diagram.isVisible(), true, 'desktop visibility settings do not hide the OBS diagram');

  await send('gamepads', [{ ...sample, buttons: [false] }]);
  await page.clock.runFor(250);
  await send('input', { kind: 'keyDown', vk: 65, scan: 30, repeat: false });
  assert.equal(await diagram.isVisible(), false, 'typing returns the OBS source to keyboard mode');
  await send('gamepads', [sample]);
  await diagram.waitFor();
  await send('gamepads', []);
  assert.equal(await diagram.isVisible(), false, 'disconnect hides the diagram');

  await page.goto(`${baseURL}/obs.html?gamepad=only`);
  await page.waitForFunction(() => window.obsEvents);
  await send('state', { settings: { catBreed: 'dita' }, gamepads: [sample] });
  await diagram.waitFor();
  assert.equal(await page.locator('#obs-canvas').isVisible(), false);
  assert.equal(await page.locator('#obs-canvas-3d').isVisible(), false);
  const viewport = page.viewportSize();
  const bounds = await diagram.boundingBox();
  assert.deepEqual(bounds, { x: 0, y: 0, ...viewport });

  await page.goto(`${baseURL}/obs.html?gamepad=hide`);
  await page.waitForFunction(() => window.obsEvents);
  await send('state', { settings: { catBreed: 'dita' }, gamepads: [sample] });
  assert.equal(await page.locator('#obs-canvas').isVisible(), true);
  assert.equal(await diagram.isVisible(), false);
  console.log('PASS OBS controller updates, keyboard return, disconnect, and independent controller and pet views');
} finally {
  await browser.close();
}

// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import assert from 'node:assert/strict';
import { artifact, baseURL, launchBrowser } from './helpers/browser.mjs';

const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 1250, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.testPads = [];
    Object.defineProperty(navigator, 'getGamepads', { value: () => window.testPads });
  });
  await page.goto(`${baseURL}/dita-preview.html?character=dita`);
  const a = page.locator('#preview-gamepad [data-pad-control="0"]');
  await a.waitFor();
  const c = await a.boundingBox();
  assert.ok(c);
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.down();
  await page.waitForFunction(() => document.querySelector('#preview-gamepad [data-pad-control="0"]').classList.contains('is-pressed'));
  assert.equal(await page.evaluate(() => window.ditaPreview.engine.bubbles.at(-1)?.label), 'A');
  await page.screenshot({ path: artifact('gamepad-front-preview.png') });
  await page.mouse.up();
  await page.waitForFunction(() => !document.querySelector('#preview-gamepad [data-pad-control="0"]').classList.contains('is-pressed'));

  await page.evaluate(() => {
    const buttons = Array.from({ length: 17 }, (_, index) => ({ pressed: index === 6 || index === 7 }));
    window.testPads = [{ connected: true, index: 0, id: 'Xbox', mapping: 'standard', buttons, axes: [] }];
  });
  await page.waitForFunction(() => [6, 7].every(index =>
    document.querySelector('#preview-gamepad [data-pad-control="' + index + '"]').classList.contains('is-pressed')));
  const triggerBubbles = await page.evaluate(() => window.ditaPreview.engine.bubbles
    .filter(bubble => ['LT', 'RT'].includes(bubble.label))
    .map(bubble => ({ label: bubble.label, x: bubble.x, flight: bubble.flight })));
  assert.deepEqual(triggerBubbles.map(bubble => bubble.label), ['LT', 'RT']);
  assert.ok(Math.abs(triggerBubbles[0].x - triggerBubbles[1].x) >= 30);
  const controllerLeft = await page.evaluate(() => {
    const { center, height } = window.ditaPreview.engine.gamepadArtPlacement();
    return center + (575 - 760) * height / 960;
  });
  for (const { flight } of triggerBubbles) {
    assert.ok(flight.x <= controllerLeft - 12);
    assert.ok(flight.drift < 0 && flight.rise > -flight.drift);
    const distance = Math.hypot(flight.drift, flight.rise);
    assert.ok(distance >= 45 && distance <= 70);
  }
  assert.equal(await page.locator('#preview-gamepad :is([data-pad-control="4"], [data-pad-control="5"]).is-pressed').count(), 0);
  await page.screenshot({ path: artifact('gamepad-triggers-preview.png') });
  await page.uncheck('#showGamepadDiagram');
  await page.locator('#preview-stage-gamepad').waitFor({ state: 'hidden' });
  assert.ok(await page.locator('#preview-gamepad [data-pad-control="6"].is-pressed').isVisible());
  assert.equal(await page.evaluate(() => window.ditaPreview.engine.gamepadMode), true);
  await page.check('#showGamepadDiagram');
  await page.locator('#preview-stage-gamepad').waitFor();
  await page.evaluate(() => { window.testPads = []; });
  await page.waitForFunction(() => !document.querySelector('.pad-control.is-pressed'));

  await page.selectOption('#gamepadType', 'playstation');
  await page.waitForFunction(() => document.querySelector('#preview-gamepad [data-pad-control="0"]').getAttribute('aria-label') === '×');
  await page.evaluate(() => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
    buttons[0].pressed = true;
    buttons[12].pressed = true;
    window.testPads = [{ connected: true, index: 0, id: 'DualSense', mapping: 'standard', buttons, axes: [-0.8, 0.4, 0, 0] }];
  });
  await page.waitForFunction(() => document.querySelectorAll('#preview-gamepad .pad-control.is-pressed').length === 2
    && document.querySelector('#preview-gamepad [data-pad-stick="0"]').classList.contains('is-moved'));
  const labels = await page.evaluate(() => window.ditaPreview.engine.bubbles.map(bubble => bubble.label));
  assert.ok(labels.includes('×') && labels.includes('↑'));
  assert.ok(!labels.includes('L←'));
  const stick = page.locator('#preview-gamepad [data-pad-stick="0"]');
  assert.match(await stick.getAttribute('style'), /translate\(/);
  await page.evaluate(() => { window.testPads[0].axes[0] = 0; window.testPads[0].axes[1] = 0; });
  await page.waitForFunction(() => !document.querySelector('#preview-gamepad [data-pad-stick="0"]').classList.contains('is-moved'));
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#preview-gamepad [data-pad-stick="0"]')).transform === 'none');
  await page.check('#privacy');
  await page.waitForFunction(() => document.querySelector('#preview-stage-gamepad').hidden &&
    !document.querySelector('#preview-gamepad :is(.pad-control.is-pressed, .is-moved)'));
  assert.equal(await page.evaluate(() => window.ditaPreview.engine.bubbles.length), 0);
  await page.evaluate(() => { window.testPads = []; });
  await page.uncheck('#privacy');

  await page.click('#gamepad-demo');
  await page.waitForFunction(() => !document.querySelector('#gamepad-demo').disabled);
  assert.equal(await page.locator('.pad-control.is-pressed, .is-moved').count(), 0);

  await page.evaluate(() => {
    const engine = window.ditaPreview.engine;
    window.painted = {};
    const render = engine.render.bind(engine);
    engine.render = () => {
      window.painted = { keyboard: false, mouse: false, littleCat: false };
      render();
    };
    for (const [object, method, flag] of [
      [engine, 'drawKeyboard', 'keyboard'],
      [engine, 'drawMiniMouse', 'mouse'],
      [engine.ditaRenderer, 'drawRestCat', 'littleCat'],
    ]) {
      const draw = object[method].bind(object);
      object[method] = (...args) => {
        window.painted[flag] = true;
        return draw(...args);
      };
    }
    const buttons = Array.from({ length: 17 }, (_, index) => ({ pressed: index === 0 }));
    window.testPads = [{ connected: true, index: 0, id: 'DualSense', mapping: 'standard', buttons, axes: [] }];
  });
  const stageDiagram = page.locator('#preview-stage-gamepad');
  await stageDiagram.waitFor({ state: 'visible' });
  await page.keyboard.press('KeyG');
  await page.waitForFunction(() => window.ditaPreview.engine.gamepadMode && window.painted.keyboard === false);
  assert.ok(!await page.evaluate(() => window.ditaPreview.engine.bubbles.some(bubble => bubble.label === 'G')));
  await page.locator('[data-button="left"]').click();
  await page.waitForFunction(() => window.painted.mouse && window.painted.littleCat && !window.painted.keyboard);
  await page.screenshot({ path: artifact('gamepad-mouse-mode.png') });
  await page.waitForFunction(() => !window.painted.mouse && !window.painted.littleCat && !window.painted.keyboard);
  await page.evaluate(() => {
    window.testPads[0].buttons[0].pressed = false;
  });
  await page.waitForFunction(() => !document.querySelector('#preview-stage-gamepad .is-pressed'));
  await page.waitForTimeout(220);
  await page.keyboard.press('KeyG');
  await stageDiagram.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => window.painted.keyboard && window.painted.mouse);
  await page.evaluate(() => { window.testPads[0].axes = [0.5, 0, 0, 0]; });
  await stageDiagram.waitFor({ state: 'visible' });
  await page.waitForFunction(() => window.painted.keyboard === false);

  await page.waitForFunction(() => window.ditaPreview.engine.ditaGamepad?.ready);
  await page.evaluate(() => {
    const engine = window.ditaPreview.engine;
    const paint = engine.ditaGamepad.render.bind(engine.ditaGamepad);
    engine.ditaGamepad.render = (ctx, pose) => {
      window.padPose = pose;
      paint(ctx, pose);
    };
    window.testPads[0].axes = [0, 0, 0, 0];
    window.testPads[0].buttons[6].pressed = true;
    window.testPads[0].buttons[7].pressed = true;
  });
  await page.waitForFunction(() => window.padPose?.lowered === false);
  await page.evaluate(() => {
    window.testPads[0].buttons[0].pressed = true;
  });
  await page.waitForFunction(() => window.padPose?.lowered === true);
  await page.waitForFunction(() => window.padPose?.lowered === false);
  await page.locator('#preview-gamepad-card').scrollIntoViewIfNeeded();
  await page.screenshot({ path: artifact('dita-gamepad-headset.png') });
  await page.selectOption('#gamepadLightMode', 'yellow');
  await page.waitForFunction(() => window.padPose?.lighting === 'yellow');
  await page.screenshot({ path: artifact('dita-gamepad-yellow.png') });
  await page.selectOption('#gamepadLightMode', 'rainbow');
  await page.waitForFunction(() => window.padPose?.lighting === 'rainbow');
  await page.screenshot({ path: artifact('dita-gamepad-rgb.png') });
  await page.uncheck('#gamepadHeadset');
  await page.waitForFunction(() => window.padPose?.headset === false);
  await page.screenshot({ path: artifact('dita-gamepad-feather.png') });
  const variants = await page.evaluate(() => {
    const rig = window.ditaPreview.engine.ditaGamepad;
    const ctx = document.createElement('canvas').getContext('2d');
    const reverse = new Map([...rig.images].map(([file, image]) => [image, Number(file.match(/\d+/)[0])]));
    let drawn = [];
    let paintedLight;
    ctx.drawImage = image => {
      drawn.push(reverse.get(image) ?? 'rgb');
      if (image instanceof HTMLCanvasElement) paintedLight = image.getContext('2d');
    };
    const render = overrides => {
      drawn = [];
      rig.render(ctx, { ...window.padPose, time: 1, headset: true, lighting: 'original', lowered: false, ...overrides });
      return drawn;
    };
    const high = render({});
    const low = render({ lowered: true });
    const blink = render({ time: 4.69 });
    const feather = render({ headset: false });
    const rgb = render({ lighting: 'rainbow' });
    const yellow = render({ lighting: 'yellow', time: 0 });
    const pixel = (x, y) => [...paintedLight.getImageData(x, y, 1, 1).data];
    const earAtStart = pixel(274, 49);
    const ringAtStart = pixel(303, 253);
    render({ lighting: 'yellow', time: 2.45 });
    const earAtPeak = pixel(274, 49);
    const ringLater = pixel(303, 253);
    const pixels = () => [...paintedLight.getImageData(0, 0, paintedLight.canvas.width, paintedLight.canvas.height).data];
    render({ lighting: 'rainbow', time: 1 });
    const initialPixels = pixels();
    render({ lighting: 'rainbow', time: 2 });
    return { high, low, blink, feather, rgb, yellow, earAtStart, earAtPeak, ringAtStart, ringLater, animated: pixels().some((v, i) => v !== initialPixels[i]) };
  });
  assert.ok(variants.high.includes(17) && !variants.high.includes(20));
  assert.ok(variants.low.includes(20) && !variants.low.includes(17));
  assert.ok(variants.high.every((id, i) => i === 0 || variants.high[i - 1] < id));
  assert.ok(variants.blink.includes(43) && !variants.blink.includes(44) && !variants.blink.includes(45));
  assert.ok(variants.feather.includes(35) && variants.feather.includes(36) && !variants.feather.includes(37));
  assert.ok(variants.high.includes(38) && variants.rgb.includes('rgb') && variants.animated);
  assert.ok(variants.yellow.includes('rgb'));
  assert.deepEqual(variants.earAtStart, [246, 228, 151, 255]);
  assert.ok(variants.earAtPeak[1] > variants.earAtPeak[0]);
  assert.notDeepEqual(variants.ringAtStart, variants.ringLater);
  assert.ok(variants.ringAtStart[0] > variants.ringAtStart[2] && variants.ringLater[0] > variants.ringLater[2]);

  const transforms = await page.evaluate(() => {
    const rig = window.ditaPreview.engine.ditaGamepad;
    const ctx = document.createElement('canvas').getContext('2d');
    const names = new Map([...rig.images].map(([file, image]) => [image, file]));
    let drawn = {};
    ctx.drawImage = image => {
      const { a, b, e, f } = ctx.getTransform();
      drawn[names.get(image)] = { a, b, e, f };
    };
    const render = overrides => {
      drawn = {};
      rig.render(ctx, { ...window.padPose, time: 20, gazeX: .5, gazeY: .5, private: false,
        expression: 'normal', lowered: false, headset: true, lighting: 'original', ...overrides });
      return drawn;
    };
    return {
      idle: render({}),
      pressed: render({ time: 20.05, lowered: true }),
      gaze: render({ time: 20.1, gazeX: .8, gazeY: .8 }),
      tenseHigh: render({ expression: 'tense' }),
      tenseLow: render({ expression: 'tense', lowered: true }),
      tenseFeather: render({ expression: 'tense', headset: false }),
      relaxed: render({ expression: 'relaxed' }),
      relaxedPressed: render({ expression: 'relaxed', lowered: true }),
      relaxedBlink: render({ expression: 'relaxed', time: 4.69 }),
      relaxedFeather: render({ expression: 'relaxed', headset: false }),
    };
  });
  assert.deepEqual(transforms.pressed['layer-40.png'], transforms.idle['layer-40.png']);
  assert.deepEqual(transforms.pressed['layer-41.png'], transforms.idle['layer-41.png']);
  assert.ok(transforms.tenseHigh['tense-layer-45.png'] && transforms.tenseHigh['layer-26.png']);
  assert.ok(transforms.tenseLow['tense-layer-45.png'] && transforms.tenseLow['layer-30.png']);
  assert.equal(transforms.tenseHigh['layer-42.png'], undefined);
  assert.ok(transforms.tenseHigh['layer-39.png'] && transforms.tenseFeather['layer-36.png']);
  assert.equal(transforms.tenseFeather['layer-39.png'], undefined);
  assert.ok(transforms.relaxed['relaxed-layer-58.png'] && transforms.relaxed['relaxed-layer-51.png']);
  assert.equal(transforms.relaxed['relaxed-layer-55.png'], undefined);
  assert.ok(transforms.relaxedBlink['relaxed-layer-55.png']);
  assert.equal(transforms.relaxedBlink['relaxed-layer-58.png'], undefined);
  assert.ok(transforms.relaxedFeather['relaxed-layer-48.png']);
  assert.equal(transforms.relaxedFeather['relaxed-layer-51.png'], undefined);
  assert.deepEqual(transforms.relaxed, transforms.relaxedPressed);
  const shift = (layer, axis) => transforms.gaze[layer][axis] - transforms.idle[layer][axis];
  for (const axis of ['e', 'f']) {
    assert.ok(shift('layer-47.png', axis) > shift('layer-45.png', axis));
    assert.ok(shift('layer-45.png', axis) > 0);
  }

  await page.selectOption('#gamepadShellColor', 'yellow');
  await page.selectOption('#gamepadPressedColor', 'pink');
  await page.waitForFunction(() => {
    const stage = document.querySelector('#preview-stage-gamepad');
    return stage.dataset.shell === 'yellow' && stage.dataset.pressedColor === 'pink';
  });
  assert.equal(await stageDiagram.locator('.pad-body').evaluate(el => getComputedStyle(el).fill), 'rgb(251, 248, 237)');
  assert.equal(await stageDiagram.locator('.is-pressed .pad-surface').first().evaluate(el => getComputedStyle(el).fill), 'rgb(255, 152, 207)');
  await stageDiagram.scrollIntoViewIfNeeded();
  const beforeDrag = await stageDiagram.boundingBox();
  assert.ok(beforeDrag);
  const drag = async box => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 65, box.y + box.height / 2 - 35, { steps: 5 });
    await page.mouse.up();
  };
  await drag(beforeDrag);
  const moved = await stageDiagram.boundingBox();
  assert.ok(moved.x < beforeDrag.x - 40 && moved.y < beforeDrag.y - 20);
  await page.check('#gamepadDiagramLocked');
  await page.waitForFunction(() => document.querySelector('#preview-stage-gamepad').dataset.locked === 'true');
  await stageDiagram.scrollIntoViewIfNeeded();
  const locked = await stageDiagram.boundingBox();
  await drag(locked);
  assert.deepEqual(await stageDiagram.boundingBox(), locked);
  await page.screenshot({ path: artifact('dita-gamepad-diagram-colors.png') });

  assert.deepEqual(errors, []);
  console.log('PASS: controller artwork, press/release, bubbles, multiple inputs, stick motion, privacy, demo and input mode switching.');
} finally {
  await browser.close();
}

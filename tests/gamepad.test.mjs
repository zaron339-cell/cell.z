import test from 'node:test';
import assert from 'node:assert/strict';
import { desktopGamepadDiagram, DitaGamepadPose, GamepadFeedback, gamepadFamily, InputDeviceMode } from '../src/gamepad.ts';

const pad = (device, buttons = [], axes = [], standard = true) => ({
  key: device, device, buttons, axes, standard,
});

test('desktop controller-only mode stays visible after keyboard input or disconnect', () => {
  const deviceMode = new InputDeviceMode();
  const feedback = new GamepadFeedback();
  feedback.update([pad('Xbox', [true])], 'auto');
  deviceMode.gamepad(true, 0);
  assert.equal(desktopGamepadDiagram(feedback.diagram, deviceMode.current === 'gamepad', true, true, 'auto').buttons[0], true);
  feedback.update([pad('Xbox', [false])], 'auto');
  deviceMode.gamepad(false, 20);
  assert.equal(deviceMode.keyboard(false, 250), true);
  assert.equal(desktopGamepadDiagram(feedback.diagram, deviceMode.current === 'gamepad', false, true, 'auto'), null);
  assert.equal(desktopGamepadDiagram(feedback.diagram, deviceMode.current === 'gamepad', true, false, 'auto').family, 'xbox');
  assert.deepEqual(desktopGamepadDiagram(null, false, true, false, 'playstation').buttons, []);
});

test('identifies common hardware names and vendor IDs, with generic fallback', () => {
  assert.equal(gamepadFamily('Xbox 360 Controller'), 'xbox');
  assert.equal(gamepadFamily('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'), 'playstation');
  assert.equal(gamepadFamily('057e-2009-Pro Controller'), 'nintendo');
  assert.equal(gamepadFamily('USB Gamepad'), 'generic');
});

test('manual family overrides detected labels and held controls only fire once', () => {
  const feedback = new GamepadFeedback();
  const xbox = pad('Xbox', [true]);
  assert.deepEqual(feedback.update([xbox], 'nintendo'), ['B']);
  assert.deepEqual(feedback.update([xbox], 'auto'), []);
  feedback.update([pad('Xbox')], 'auto');
  assert.deepEqual(feedback.update([xbox], 'auto'), ['A']);
  feedback.update([], 'auto');
  assert.deepEqual(feedback.update([xbox], 'auto'), ['A']);
});

test('stick directions update the diagram without emitting bubbles', () => {
  const feedback = new GamepadFeedback();
  assert.deepEqual(feedback.update([pad('DualSense', [], [0.8, -0.4])], 'auto'), []);
  assert.deepEqual(feedback.diagram.axes, [0.8, -0.4, 0, 0]);
  assert.deepEqual(feedback.update([pad('DualSense', [], [0, 0])], 'auto'), []);
  assert.deepEqual(feedback.diagram.axes, [0, 0, 0, 0]);
});

test('muted input still tracks held buttons and stick clicks keep their bubbles', () => {
  const feedback = new GamepadFeedback();
  const click = pad('DualSense', Array.from({ length: 12 }, (_, index) => index === 10));
  assert.deepEqual(feedback.update([click], 'auto', false), []);
  assert.deepEqual(feedback.update([click], 'auto'), []);
  feedback.update([pad('DualSense')], 'auto');
  assert.deepEqual(feedback.update([click], 'auto'), ['L3']);
});

test('unknown physical button order stays numbered even with a manual label preference', () => {
  const feedback = new GamepadFeedback();
  assert.deepEqual(feedback.update([pad('USB', [true], [0.8], false)], 'playstation'), ['#1']);
});

test('the diagram keeps simultaneous inputs lit and clears each control on release', () => {
  const feedback = new GamepadFeedback();
  assert.deepEqual(feedback.update([pad('DualSense', [true, true], [0.8, -0.4])], 'auto'), ['×', '○']);
  assert.equal(feedback.diagram.family, 'playstation');
  assert.deepEqual(feedback.diagram.buttons, [true, true]);
  assert.deepEqual(feedback.diagram.axes, [0.8, -0.4, 0, 0]);
  assert.deepEqual(feedback.update([pad('DualSense', [false, true], [0, 0])], 'nintendo'), []);
  assert.equal(feedback.diagram.family, 'nintendo');
  assert.deepEqual(feedback.diagram.buttons, [false, true]);
  feedback.update([], 'auto');
  assert.equal(feedback.diagram, null);
});

test('the diagram follows the last controller used and skips unknown mappings', () => {
  const feedback = new GamepadFeedback();
  const xbox = pad('Xbox', [true]);
  feedback.update([xbox, pad('DualSense')], 'auto');
  assert.equal(feedback.diagram.family, 'xbox');
  feedback.update([xbox, pad('DualSense', [true])], 'auto');
  assert.equal(feedback.diagram.family, 'playstation');
  feedback.update([xbox, pad('DualSense')], 'auto');
  assert.equal(feedback.diagram.family, 'playstation');
  feedback.update([pad('Unknown', [true], [], false)], 'auto');
  assert.equal(feedback.diagram, null);
});

test('controller input wins during overlap and a fresh keyboard press returns to keyboard mode', () => {
  const mode = new InputDeviceMode();
  assert.equal(mode.current, 'keyboard');
  mode.gamepad(false, 10);
  assert.equal(mode.current, 'keyboard');
  mode.gamepad(true, 20);
  assert.equal(mode.current, 'gamepad');
  assert.equal(mode.keyboard(false, 900), false);
  mode.gamepad(false, 1000);
  assert.equal(mode.keyboard(false, 1099), false);
  assert.equal(mode.keyboard(true, 1500), false);
  assert.equal(mode.current, 'gamepad');
  assert.equal(mode.keyboard(false, 1501), true);
  assert.equal(mode.current, 'keyboard');
  mode.gamepad(true, 1600);
  assert.equal(mode.current, 'gamepad');
});

test('Windows-injected key events cannot steal gamepad mode in between presses', () => {
  const mode = new InputDeviceMode();
  assert.equal(mode.keyboard(false, 0, true), true);
  mode.gamepad(true, 100);
  mode.gamepad(false, 150);
  assert.equal(mode.keyboard(false, 500, true), false);
  assert.equal(mode.current, 'gamepad');
  mode.gamepad(true, 520);
  mode.gamepad(false, 550);
  assert.equal(mode.keyboard(false, 900, false), true);
  assert.equal(mode.current, 'keyboard');
});

test('controller activity tracks sticks and held buttons independently of bubble visibility', () => {
  const feedback = new GamepadFeedback();
  feedback.update([pad('Xbox', [], [0.4])], 'auto', false);
  assert.equal(feedback.active, true);
  feedback.update([pad('Xbox', [true], [0])], 'auto', false);
  assert.equal(feedback.active, true);
  feedback.update([pad('Xbox', [], [0.07])], 'auto', false);
  assert.equal(feedback.active, false);
});


test('only a new standard non-trigger button press requests the arm pose', () => {
  const feedback = new GamepadFeedback();
  const buttons = (...indices) => Array.from({ length: 17 }, (_, index) => indices.includes(index));
  feedback.update([pad('Xbox', buttons(6, 7), [0.8])], 'auto', false);
  assert.equal(feedback.posePressed, false);
  feedback.update([pad('Xbox', buttons(0, 6, 7))], 'auto', false);
  assert.equal(feedback.posePressed, true);
  feedback.update([pad('Xbox', buttons(0, 6, 7))], 'auto');
  assert.equal(feedback.posePressed, false);
  feedback.update([pad('Xbox', buttons(0, 6, 7, 10))], 'auto');
  assert.equal(feedback.posePressed, true);
});

test('Dita only gets tense after sustained fast single or paired presses', () => {
  for (const [buttons, threshold, step] of [[[true], 6, 115], [[true, true], 5, 145]]) {
    const pose = new DitaGamepadPose();
    for (let i = 0; i < threshold; i++) {
      const now = i * step;
      pose.update('Xbox', buttons, now);
      assert.equal(pose.expression(now), i + 1 === threshold ? 'tense' : 'normal');
      pose.update('Xbox', [], now + 50);
    }
    const last = (threshold - 1) * step;
    assert.equal(pose.lowered(last), true);
    assert.equal(pose.lowered(last + 120), false);
    assert.equal(pose.expression(last + 651), 'normal');
  }
  const pose = new DitaGamepadPose();
  for (let i = 0; i < 8; i++) pose.update('Xbox', [true, true], i * 100);
  assert.equal(pose.expression(700), 'normal');
  for (let i = 0; i < 8; i++) {
    pose.update('Xbox', [], 1000 + i * 250);
    pose.update('Xbox', [true], 1050 + i * 250);
  }
  assert.equal(pose.expression(2800), 'normal');
});

test('Dita relaxes after 3.5 seconds and only a button other than A or B wakes her', () => {
  const pose = new DitaGamepadPose();
  pose.update('Xbox', [false, false, true], 0);
  pose.update('Xbox', [], 30);
  assert.equal(pose.expression(3499), 'normal');
  pose.update('Xbox', [], 3500);
  assert.equal(pose.expression(3500), 'relaxed');
  for (let i = 0; i < 10; i++) {
    pose.update('Xbox', [true, true], 3510 + i * 100);
    assert.equal(pose.expression(3510 + i * 100), 'relaxed');
    assert.equal(pose.lowered(3510 + i * 100), false);
    pose.update('Xbox', [], 3560 + i * 100);
  }
  pose.update('Xbox', [false, false, false, false, false, false, true], 4600);
  assert.equal(pose.expression(4600), 'normal');
  assert.equal(pose.lowered(4600), false);
  assert.equal(pose.expression(9000), 'normal');
  pose.update('Xbox', [], 9000);
  assert.equal(pose.expression(9000), 'relaxed');
});

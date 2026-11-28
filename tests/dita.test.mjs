// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlight, sampleFlight, mouseLabel, hasTail, limitReach } from '../src/ditaFeedback.ts';
import { effectivePrivacy, volume } from '../src/ditaSettings.ts';

test('bubbles start at the pressed key and drift both ways while rising and fading', () => {
  for (const random of [() => 0.1, () => 0.9]) {
    const f = createFlight(123, 321, random);
    assert.deepEqual(sampleFlight(f, 0), { x: 123, y: 321, alpha: 1 });
    const mid = sampleFlight(f, 0.5);
    assert.ok(mid.y < 321);
    assert.ok(mid.alpha > 0 && mid.alpha < 1);
    assert.equal(Math.sign(mid.x - 123), random() < 0.5 ? -1 : 1);
    assert.equal(sampleFlight(f, 1).alpha, 0);
    assert.deepEqual(sampleFlight(f, 0.5), mid);
  }
});
test('mouse labels are explicit and unknown buttons are ignored', () => {
  assert.deepEqual(['left','right','side1','side2'].map(mouseLabel), ['左键','右键','侧键1','侧键2']);
  assert.equal(mouseLabel('unknown'), null);
});
test('dita has no tail while existing cats keep their tail', () => {
  assert.equal(hasTail('dita'), false);
  assert.equal(hasTail('chuniaochuang'), false);
  assert.equal(hasTail('black'), true);
  assert.equal(hasTail('ragdoll'), true);
});
test('manual privacy stays active when automatic password protection turns off', () => {
  assert.equal(effectivePrivacy(false, { manualPrivacy: true }), true);
  assert.equal(effectivePrivacy(true, { manualPrivacy: false }), true);
  assert.equal(effectivePrivacy(false, {}), false);
});
test('audio volumes remain bounded with missing and invalid saved settings', () => {
  assert.equal(volume(undefined), 0.5);
  assert.equal(volume(NaN), 0.5);
  assert.equal(volume(-10), 0);
  assert.equal(volume(10), 1);
});
test('sprite hands keep nearby targets and limit distant reaches without changing direction', () => {
  const shoulder = { x: 100, y: 200 };
  assert.deepEqual(limitReach(shoulder, { x: 110, y: 210 }, 60), { x: 110, y: 210 });
  const far = limitReach(shoulder, { x: 400, y: 600 }, 60);
  assert.ok(Math.abs(Math.hypot(far.x - 100, far.y - 200) - 60) < 1e-8);
  assert.ok(Math.abs((far.x - 100) / (far.y - 200) - 0.75) < 1e-8);
  assert.deepEqual(limitReach(shoulder, shoulder, 60), shoulder);
});

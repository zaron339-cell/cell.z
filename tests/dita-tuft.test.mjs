// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import test from 'node:test';
import assert from 'node:assert/strict';
import { DitaTuftSpring } from '../src/ditaTuft.ts';

test('tuft reacts to action, overshoots, and settles after movement stops', () => {
  const spring = new DitaTuftSpring();
  spring.step(0, 0, .5, 'idle');
  const samples = [];
  for (let i=1;i<=600;i++) samples.push(spring.step(i/120, 0, .5, 'keyboard'));
  assert.ok(Math.max(...samples) > .025, 'action should produce visible movement');
  assert.ok(Math.min(...samples) < -.002, 'spring should bounce past rest');
  assert.ok(Math.abs(samples.at(-1)) < .0001, 'spring should settle');
});

test('tuft follows gaze and body movement with bounded motion at different frame rates', () => {
  for (const fps of [30,60,120]) {
    const spring = new DitaTuftSpring();
    spring.step(0, 0, .5, 'idle');
    const a = spring.step(1/fps, -.05, 1, 'idle');
    assert.ok(a > 0, 'movement should displace the tuft');
    for(let i=2;i<fps*3;i++) {
      const value = spring.step(i/fps, Math.sin(i)*.075, i%2, i%2?'mouse':'keyboard');
      assert.ok(Number.isFinite(value) && Math.abs(value)<=.2);
    }
    assert.equal(spring.step(100, 0, .5, 'idle'), 0, 'waking after a long pause starts at rest');
  }
});

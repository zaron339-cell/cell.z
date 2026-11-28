// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import test from 'node:test';
import assert from 'node:assert/strict';
import { ditaHandMode, ditaLeftHandVariant } from '../src/ditaPose.ts';
test('dita switches idle, keyboard and mouse hand sets with mouse priority', () => {
  assert.equal(ditaHandMode(5000, -Infinity, -Infinity, false, false), 'idle');
  assert.equal(ditaHandMode(5000, 4900, 0, false, false), 'keyboard');
  assert.equal(ditaHandMode(5000, 4900, 4900, false, false), 'mouse');
  assert.equal(ditaHandMode(5000, 0, 4900, false, false), 'mouse');
  assert.equal(ditaHandMode(5000, 0, 0, true, false), 'keyboard');
  assert.equal(ditaHandMode(5000, 0, 0, false, true), 'mouse');
  assert.equal(ditaHandMode(7000, 4900, 4900, false, false), 'idle');
});
test('left-hand alternative follows screen key position across keyboard sizes', () => {
  assert.equal(ditaLeftHandVariant(null,200,300),'near');
  assert.equal(ditaLeftHandVariant(100,200,300),'near');
  assert.equal(ditaLeftHandVariant(180,200,300),'far');
  assert.equal(ditaLeftHandVariant(300,320,240),'far');
  assert.equal(ditaLeftHandVariant(250,320,240),'near');
});

test('typing gaps return to default after 150ms while a held key keeps keyboard hands',()=>{assert.equal(ditaHandMode(5000,4800,0,false,false),'idle');assert.equal(ditaHandMode(5000,4800,0,true,false),'keyboard');});

// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import test from 'node:test';
import assert from 'node:assert/strict';
import { ditaBlinking } from '../src/ditaBlink.ts';
test('blink briefly closes both pose variants and opens again',()=>{
 for(const base of [0,4.8,9.6]){
  assert.equal(ditaBlinking(base+4.5),false);
  assert.equal(ditaBlinking(base+4.68),true);
  assert.equal(ditaBlinking(base+4.79),false);
 }
});

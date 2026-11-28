// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { inputCode, resolveSound, choosePack } from '../src/inputSoundPack.ts';

const catalog=JSON.parse(readFileSync(new URL('../src/assets/input-audio/catalog.json',import.meta.url)));

test('user recording choices preserve device-specific defaults',()=>{
  assert.equal(catalog.filter(p=>p.kind==='keyboard').length,5);
  assert.equal(catalog.filter(p=>p.kind==='mouse').length,3);
  assert.equal(choosePack(catalog,'keyboard','crisp').id,'gravastar-v75');
  assert.ok(!catalog.some(p=>['gravastar-v60','keyboard-third'].includes(p.id)));
  assert.equal(choosePack(catalog,'mouse','soft').id,'incott-g23');
  assert.equal(choosePack(catalog,'mouse','gravastar-v75').kind,'mouse');
});

test('physical key mapping preserves space, letters, modifiers and mouse buttons',()=>{
  assert.equal(inputCode('keyboard',65),'KeyA');
  assert.equal(inputCode('keyboard',32),'Space');
  assert.equal(inputCode('keyboard',161),'ShiftRight');
  assert.equal(inputCode('keyboard',112),'F1');
  assert.equal(inputCode('keyboard',186),'Semicolon');
  assert.equal(inputCode('mouse','right'),'MouseRight');
});

test('samples use per-key recordings and unsupported wheels stay silent',()=>{
  const keyboard=choosePack(catalog,'keyboard','gravastar-v75');
  const space=resolveSound(keyboard,'Space'), letter=resolveSound(keyboard,'KeyA');
  assert.notEqual(space.start,letter.start);
  assert.ok(space.end>space.start);
  assert.ok(resolveSound(keyboard,'UnmappedKey'));
  assert.equal(resolveSound(choosePack(catalog,'mouse','incott-g23'),'MouseWheelUp'),null);
  assert.ok(resolveSound(choosePack(catalog,'mouse','gateron-red'),'MouseWheelUp'));
  for(const pack of catalog)for(const sample of Object.values(pack.definitions)){
    assert.ok(sample.start>=0&&sample.end>sample.start);
    if(process.env.CELLZ_REQUIRE_AUDIO==='1')assert.ok(existsSync(new URL(`../src/assets/input-audio/${pack.id}/${sample.file}`,import.meta.url)));
  }
});

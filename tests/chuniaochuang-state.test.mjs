// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import test from 'node:test';
import assert from 'node:assert/strict';
import { ChuniaochuangState, spriteLayerVisible } from '../src/chuniaochuangState.ts';
test('petting requires a clear forward stroke and reversal inside the head', () => {
  const s = new ChuniaochuangState();
  s.move(10, 10, true, 0);
  assert.equal(s.isPetting(0), false);
  s.move(35, 10, true, 10);
  assert.equal(s.mood(20, false, false), 'normal');
  assert.equal(s.isPetting(20), false);
  s.move(15, 10, true, 30);
  assert.equal(s.mood(35, false, false), 'happy');
  assert.equal(s.isPetting(35), true);
  assert.equal(s.overHead, true);
  s.move(100, 100, false, 40);
  assert.equal(s.overHead, false);
  assert.equal(s.isPetting(40), false);
  s.move(10,10,true,50);
  assert.equal(s.isPetting(50), false);
  assert.equal(s.mood(50,false,false),'normal');
  assert.equal(s.mood(1000, false, false), 'normal');
});
test('hover, jitter, single direction, leaving and long pauses cannot complete a stroke', () => {
  const s = new ChuniaochuangState();
  s.move(10,10,true,0);
  for(let i=1;i<=20;i++) s.move(10+(i%2),10,true,i*10);
  assert.equal(s.mood(210,false,false),'normal');
  s.move(50,10,true,220); s.move(80,10,true,230);
  assert.equal(s.mood(240,false,false),'normal');
  s.move(60,10,true,1000);
  assert.equal(s.mood(1010,false,false),'normal');
  s.move(100,100,false,1020); s.move(20,10,true,1030); s.move(35,10,true,1040);
  assert.equal(s.mood(1050,false,false),'normal');
});
test('wide sweeps require both legs to cross the head center', () => {
  const s = new ChuniaochuangState();
  const center = { x: 0, y: 0, rx: 20, ry: 15 };
  const move = (x, y, t) => s.move(x, y, true, t, center);
  move(-100, 0, 0); move(-65, 0, 10); move(-100, 0, 20);
  assert.equal(s.isPetting(20), false);
  move(-100, 0, 700); move(100, 0, 710); move(85, 0, 720);
  assert.equal(s.isPetting(720), false);
  move(-100, 0, 730);
  assert.equal(s.isPetting(730), true);
  move(-60, 0, 1200); move(-85, 0, 1420);
  assert.equal(s.isPetting(1431), false, 'outside movement cannot renew the expression');
});
test('rapid left clicks on head trigger anger, other clicks do not, and anger recovers', () => {
  const s = new ChuniaochuangState();
  for (let i=0;i<10;i++) s.click('left', i*50);
  assert.equal(s.mood(500,false,false), 'normal');
  s.move(10,10,true,1000);
  for (let i=0;i<5;i++) s.click('left',1000+i*100);
  assert.equal(s.mood(1500,false,false),'angry');
  s.move(20,10,true,1600);
  assert.equal(s.mood(1700,false,false),'angry');
  assert.equal(s.mood(5500,false,false),'normal');
});
test('sleep and privacy choose exclusive artwork states', () => {
  const s = new ChuniaochuangState();
  assert.equal(s.mood(0,false,true),'sleep');
  assert.equal(s.mood(0,true,true),'privacy');
  s.move(1,1,true,0);s.move(25,1,true,10);s.move(1,1,true,20);
  assert.equal(s.mood(30,false,true),'happy');
});
test('each expression shows only its assigned PSD variants', () => {
  const ids = ['eyes','closed-eyes','mouth','unhappy-mouth','dark-face','blush','relaxed-icon','angry-icon','sleep-icon','pet-hand','open-mouth','surprise-icon'];
  const visible = mood => ids.filter(id => spriteLayerVisible(id,mood,false));
  assert.deepEqual(visible('happy'), ['closed-eyes','mouth','blush','relaxed-icon']);
  assert.deepEqual(visible('angry'), ['closed-eyes','unhappy-mouth','dark-face','angry-icon']);
  assert.deepEqual(visible('sleep'), ['closed-eyes','mouth','sleep-icon']);
  assert.deepEqual(visible('normal'), ['eyes','mouth']);
});

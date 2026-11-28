// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import test from 'node:test';
import assert from 'node:assert/strict';
import { ditaResting, DitaPetMotion } from '../src/ditaRest.ts';
test('rest begins after six seconds without keyboard input even while using the mouse',()=>{
 assert.equal(ditaResting(5999,0,false),false);
 assert.equal(ditaResting(6000,0,false),true);
 assert.equal(ditaResting(9000,0,true),false);
 assert.equal(ditaResting(9000,8999,false),false);
});
test('pet sway follows alternating strokes, stays subtle, and settles',()=>{
 const motion=new DitaPetMotion();motion.step(0,0,false);
 let angle=0;for(let i=1;i<=15;i++)angle=motion.step(i/60,i*4,true);
 assert.ok(angle>0&&angle<=.035);
 for(let i=16;i<=35;i++)angle=motion.step(i/60,60-(i-15)*4,true);
 assert.ok(angle<0&&angle>=-.035);
 for(let i=36;i<=180;i++)angle=motion.step(i/60,-20,false);
 assert.ok(Math.abs(angle)<.0001);
});

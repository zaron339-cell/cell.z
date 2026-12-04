// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { launchBrowser, artifact, baseURL } from './helpers/browser.mjs';
import assert from 'node:assert/strict';
const browser=await launchBrowser();
const page=await browser.newPage({viewport:{width:1250,height:1000}});
try{
 await page.goto(`${baseURL}/dita-preview.html?character=dita`);
 await page.waitForFunction(()=>window.ditaPreview?.engine.ditaRenderer?.ready);
 const draw=(resting,time,age=500)=>page.evaluate(({resting,time,age})=>{
  const e=window.ditaPreview.engine,ctx=document.querySelector('#pet').getContext('2d'),original=ctx.drawImage,seen=[];
  e.elapsed=time;e.lastAnyKeyAt=performance.now()-(resting?6500:age);e.lastMouseMoveAt=e.lastMouseClickAt=-Infinity;
  ctx.drawImage=function(...args){if(args[0]?.src)seen.push(args[0].src);return original.apply(this,args);};
  e.render();ctx.drawImage=original;return seen;
 },{resting,time,age});
 let frames=await draw(false,4.68);
 assert.ok(frames.some(s=>s.includes('current-layer-107.png')));
 assert.ok(frames.every(s=>!s.includes('current-layer-39.png')));
 await page.locator('.stage').screenshot({path:artifact('dita-active-blink.png')});
 frames=await draw(true,4.68);
 assert.ok(frames.some(s=>s.includes('rest-layer-148.png')));
 assert.ok(frames.some(s=>s.includes('rest-layer-147.png')),'brows remain during rest blink');
 assert.ok(!frames.some(s=>s.includes('rest-layer-47.png')));
 frames=await draw(true,4.8);
 assert.ok(frames.some(s=>s.includes('rest-layer-47.png')));
 assert.ok(frames.every(s=>!s.includes('rest-layer-148.png')));
 frames=await draw(false,5);
 await page.waitForTimeout(160);frames=await draw(false,5.2);
 for(const i of [3,4,19,20])assert.ok(frames.some(s=>s.includes(`current-layer-${i}.png`)),'gap uses lowered keyboard hands');
 assert.ok(frames.every(s=>!s.includes('current-layer-37.png')&&!s.includes('current-layer-38.png')),'gap does not use hand-near-face default');
 await draw(false,5.4,2200);frames=await draw(false,5.6,2200);
 for(const i of [37,38])assert.ok(frames.some(s=>s.includes(`current-layer-${i}.png`)),'after two seconds the original default hands render');
 assert.ok(frames.every(s=>!s.includes('current-layer-3.png')&&!s.includes('current-layer-19.png')),'default does not keep lowered keyboard hands');
 assert.ok(frames.every(s=>!s.includes('rest-layer-146.png')),'two-second default is separate from the six-second rest rig');
 const gaze=await page.evaluate(()=>{
  const engine=window.ditaPreview.engine,ctx=document.querySelector('#pet').getContext('2d'),original=ctx.drawImage;
  const render=(percent,x,y)=>{
   engine.setRestEyeFollowPercent(percent);
   engine.lastAnyKeyAt=performance.now()-6500;engine.elapsed=5.2;
   engine.lastMouseNX=x;engine.lastMouseNY=y;
   const layers=[];
   ctx.drawImage=function(image,...args){
    if(image.src?.match(/rest-layer-(47|48|49)\.png$/)) layers.push(args);
    return original.call(this,image,...args);
   };
   try {engine.render();return layers;} finally {ctx.drawImage=original;}
  };
  return {disabled:[render(0,0,0),render(0,1,1)],full:[render(100,0,0),render(100,1,1)],half:[render(50,0,0),render(50,1,1)]};
 });
 const originalLayers=[[560,536,223,75],[559,532,226,82],[582,557,179,35]];
 assert.deepEqual(gaze.disabled,[originalLayers,originalLayers]);
 const travel=([from,to])=>to.map((crop,i)=>[crop[4]-from[i][4],crop[5]-from[i][5]].map(n=>Math.round(n*100)/100));
 assert.deepEqual(travel(gaze.full),[[20,16],[25,16],[20,16],[25,16],[25.6,21],[32,21]]);
 assert.deepEqual(travel(gaze.half),[[10,8],[12.5,8],[10,8],[12.5,8],[12.8,10.5],[16,10.5]]);
 await page.goto(`${baseURL}/menu.html`);
 assert.equal(await page.locator('#rest-eye-follow').inputValue(),'100');
 await page.locator('#rest-eye-follow').fill('65');
 assert.equal(await page.locator('#rest-eye-follow-value').textContent(),'65%');
 assert.equal(await page.locator('[data-tab-panel="appearance"] [data-dita="manualPrivacy"]').isVisible(),true);
 assert.equal(await page.locator('[data-tab-panel="appearance"] #sw-typing-sound').count(),0);
 await page.locator('[data-tab="sound"]').click();
 const sound=page.locator('[data-tab-panel="sound"]');
 await sound.locator('#sw-typing-sound').waitFor();
 assert.equal(await sound.locator('[data-dita-preview]').count(),2);
 assert.equal(await sound.locator('[data-dita="keyboardTone"] option').count()>0,true);
 await sound.locator('#sw-typing-sound').click();
 assert.equal(await sound.locator('#sw-typing-sound').getAttribute('aria-checked'),'true');
 await page.locator('[data-tab="interact"]').click();
 assert.equal(await page.locator('[data-tab-panel="interact"] [data-i18n="menu.section_gamepad"]').isVisible(),true);
 assert.equal(await sound.isVisible(),false);
 console.log('PASS blink art for both poses, lowered keyboard hands, independent sound tab and controller settings.');
}finally{await browser.close();}

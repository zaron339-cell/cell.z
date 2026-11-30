// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { launchBrowser, artifact, baseURL } from './helpers/browser.mjs';
import assert from 'node:assert/strict';
const browser=await launchBrowser();
const page=await browser.newPage({viewport:{width:1250,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(`${baseURL}/dita-preview.html?character=dita`);
 await page.waitForFunction(()=>window.ditaPreview?.engine.ditaRenderer?.ready&&window.ditaPreview.engine.chuniaochuang?.ready);
 assert.equal(await page.locator('#character option').count(),2);
 await page.evaluate(()=>{const e=window.ditaPreview.engine;e.onKeyDown(65,false);e.onKeyUp(65);});
 const readFaceAlpha=()=>page.evaluate(async()=>{
  const e=window.ditaPreview.engine,ctx=document.querySelector('#pet').getContext('2d'),draw=ctx.drawImage;
  let alpha=0;ctx.drawImage=function(...args){if(args[0]?.src?.includes('current-layer-101.png'))alpha=Math.max(alpha,this.globalAlpha);return draw.apply(this,args);};
  e.render();ctx.drawImage=draw;return alpha;
 });
 const faceAlpha=await readFaceAlpha();
 assert.ok(faceAlpha>.95,'normal eyebrows, lashes and mouth must render at full opacity');
 await page.locator('.stage').screenshot({path:artifact('dita-normal-face-fixed.png')});

 await page.locator('[data-wheel="120"]').click();assert.equal(await page.evaluate(()=>window.ditaPreview.engine.bubbles.at(-1).label),'滚轮↑');
 await page.waitForTimeout(110);await page.locator('[data-wheel="-120"]').click();assert.equal(await page.evaluate(()=>window.ditaPreview.engine.bubbles.at(-1).label),'滚轮↓');
 await page.evaluate(()=>{const e=window.ditaPreview.engine;e.lastMouseMoveAt=e.lastMouseClickAt=-Infinity;e.onKeyDown(65,false);});
 await page.waitForTimeout(50);assert.equal(await page.evaluate(()=>window.ditaPreview.engine.getDitaHandMode()),'keyboard');
 await page.evaluate(()=>window.ditaPreview.engine.onKeyUp(65));await page.waitForTimeout(320);
 assert.equal(await page.evaluate(()=>window.ditaPreview.engine.ditaRenderer.mode),'ready');
 const head=await page.evaluate(()=>{const e=window.ditaPreview.engine,s=(e.catBaseY-e.catTopY)/833;const p=e.logicalToCssPoint(e.catCenterX+(630-635.5)*s,e.catBaseY+(400-944)*s);const r=document.querySelector('#pet').getBoundingClientRect();return{x:r.left+p.x,y:r.top+p.y};});
 await page.mouse.move(head.x-30,head.y);assert.equal(await page.evaluate(()=>window.ditaPreview.engine.chuniaochuangState.isPetting(performance.now())),false);
 await page.mouse.move(head.x+30,head.y,{steps:5});assert.equal(await page.evaluate(()=>window.ditaPreview.engine.chuniaochuangState.isPetting(performance.now())),false);
 await page.mouse.move(head.x-30,head.y,{steps:5});assert.equal(await page.evaluate(()=>window.ditaPreview.engine.chuniaochuangState.isPetting(performance.now())),true);
 await page.waitForTimeout(160);
 assert.equal(await page.evaluate(()=>window.ditaPreview.engine.ditaRenderer.mode),'idle','petting keeps default arms');
 assert.equal(await page.locator('#pet').evaluate(c=>c.style.cursor),'none');
 await page.locator('.stage').screenshot({path:artifact('dita-open-smile.png')});
 await page.mouse.move(1,1);assert.equal(await page.locator('#pet').evaluate(c=>c.style.cursor),'');
 assert.ok(await readFaceAlpha()>.95,'normal facial lines must return clearly after petting');
 await page.selectOption('#character','chuniaochuang');
 await page.waitForFunction(()=>window.ditaPreview.engine.chuniaochuang?.ready);
 const darkAlpha=await page.evaluate(()=>{
  const e=window.ditaPreview.engine,s=e.chuniaochuangState,ctx=document.querySelector('#pet').getContext('2d'),draw=ctx.drawImage;
  s.overHead=true;for(let i=0;i<5;i++)s.click('left',performance.now());
  let alpha=null;ctx.drawImage=function(...args){if(args[0]?.src?.includes('dark-face'))alpha=this.globalAlpha;return draw.apply(this,args);};
  e.render();ctx.drawImage=draw;return alpha;
 });
 assert.equal(darkAlpha,.25,'Chuniaochuang dark face uses 25% opacity');
 await page.goto(`${baseURL}/menu.html`);
 await page.waitForSelector('[data-breed="dita"]');assert.equal(await page.locator('[data-breed]').count(),2);assert.equal(await page.locator('[data-action="toggle-sound"]').count(),0);
 await page.screenshot({path:artifact('white-settings.png')});
 await page.setViewportSize({width:360,height:420});
 await page.goto(`${baseURL}/menu.html`);
 await page.waitForSelector('[data-breed="dita"]');
 assert.equal(await page.locator('#menu-tab-body').evaluate(e=>e.scrollWidth<=e.clientWidth),true,'narrow settings avoid horizontal overflow');
 for(const setting of ['typing','mouse']){
  const toggle=page.locator(`#sw-${setting}-sound`);
  assert.ok(await toggle.evaluate(e=>getComputedStyle(e).backgroundColor.match(/\d+/g).every(channel=>Number(channel)>230)),'sound controls use the light palette');
  await toggle.click();assert.equal(await toggle.getAttribute('aria-checked'),'true');
 }
 assert.deepEqual(errors,[]);console.log('PASS two characters, deliberate Dita petting, shared hand cursor, no purr control, white settings.');
}finally{await browser.close();}

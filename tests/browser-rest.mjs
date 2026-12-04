// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { launchBrowser, artifact, baseURL } from './helpers/browser.mjs';
import assert from 'node:assert/strict';
const browser=await launchBrowser();
const page=await browser.newPage({viewport:{width:1250,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.clock.install();
try {
 await page.goto(`${baseURL}/dita-preview.html?character=dita`);
 await page.waitForFunction(()=>window.ditaPreview?.engine.ditaRenderer?.ready);
 await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
 const drawn=()=>page.evaluate(()=>{
   const e=window.ditaPreview.engine,ctx=document.querySelector('#pet').getContext('2d'),original=ctx.drawImage,list=[];
   ctx.drawImage=function(...args){if(args[0]?.src&&(args.length!==9||args[1]===0))list.push(args[0].src);return original.apply(this,args);};
   try { e.render();return list; } finally {ctx.drawImage=original;}
 });
 const isRestBody=s=>s.includes('rest-layer-')&&!/rest-layer-2(48|49|50)\.png/.test(s);
 await page.evaluate(()=>{const e=window.ditaPreview.engine;e.onKeyDown(65,false);e.onKeyUp(65);});
 assert.ok((await drawn()).some(s=>s.includes('current-layer-101.png')));
 await page.clock.runFor(5800);
 await page.mouse.move(800,300);
 assert.ok((await drawn()).every(s=>!isRestBody(s)));
 await page.clock.runFor(250);
 await drawn();await page.clock.runFor(180);
 const rest=await drawn();
 assert.ok(rest.some(s=>s.includes('rest-layer-145.png')),'rest normal mouth must be visible');
 for(const index of [9,11,13,23,25,27,39,40,46,47,48,49,147])assert.ok(rest.some(s=>s.includes(`rest-layer-${index}.png`)),`rest body/clothes/tuft/arms/face ${index} should render`);
 const eyeStack=rest.flatMap(src=>src.match(/rest-layer-(46|47|48|49)\.png$/)?.[1]??[]);
 assert.deepEqual(eyeStack,['47','48','49','46'],'rest draws iris color, iris line art and pupils underneath the upper lashes');
 assert.ok(rest.every(s=>!s.includes('current-layer-')),'whole rest rig replaces the active character');
 await page.locator('.stage').screenshot({path:artifact('dita-rest-preview.png')});
 const before=await page.evaluate(()=>window.ditaPreview.engine.lastMouseNX);
 await page.mouse.move(100,200);
 assert.notEqual(await page.evaluate(()=>window.ditaPreview.engine.lastMouseNX),before);
 assert.ok((await drawn()).some(s=>s.includes('rest-layer-47.png')),'mouse movement retains rest eyes');
 const head=await page.evaluate(()=>{const e=window.ditaPreview.engine,s=(e.catBaseY-e.catTopY)/833,p=e.logicalToCssPoint(e.catCenterX+(665-635.5)*s,e.catBaseY+(420-944)*s),r=document.querySelector('#pet').getBoundingClientRect();return{x:r.left+p.x,y:r.top+p.y};});
 await page.mouse.move(head.x-30,head.y);await page.mouse.move(head.x+30,head.y,{steps:5});await page.mouse.move(head.x-30,head.y,{steps:5});
 await page.clock.runFor(100);
 const happy=await drawn();assert.ok(happy.some(s=>s.includes('rest-layer-146.png')));
 assert.ok(happy.every(s=>!s.includes('current-layer-104.png')&&!s.includes('current-layer-106.png')),'rest petting uses its own complete expression');
 assert.ok(happy.every(s=>!s.includes('rest-layer-145.png')),'happy replaces the resting closed mouth');
 await page.locator('.stage').screenshot({path:artifact('dita-rest-petting.png')});
 const mouseArt=await page.evaluate(()=>{
  const e=window.ditaPreview.engine,ctx=document.querySelector('#pet').getContext('2d'),draw=ctx.drawImage;let point;
  const capture=()=>{const art=[];ctx.drawImage=function(...args){if(args[0]?.src?.includes('rest-layer-249.png')){const m=this.getTransform();art.push({x:m.e,y:m.f,scale:Math.hypot(m.a,m.b)});}return draw.apply(this,args);};e.render();ctx.drawImage=draw;return art;};
  e.mouseOffsetX=-10;e.mouseOffsetY=-9;const before=capture();
  e.mouseOffsetX=10;e.mouseOffsetY=9;const after=capture();
  const viewport=e.getViewportTransform();
  let mouseLabels=[];const fill=ctx.fillText;ctx.fillText=function(text,...args){mouseLabels.push(text);return fill.call(this,text,...args);};e.drawMiniMouse(ctx);ctx.fillText=fill;
  return {before,after,expectedScale:viewport.uniformScale*(e.catBaseY-e.catTopY)/833,mouseLabels,catLeft:e.mouseBaseX-10+(-2-298)*(e.catBaseY-e.catTopY)/833,mouseRight:e.mouseBaseX+10+(401-298)*(e.catBaseY-e.catTopY)/833,keyboardLeft:e.kbCenterX-e.kbWidth/2};
 });
 assert.equal(mouseArt.before.length,1,'PSD cat appears in rest');
 assert.ok(Math.abs(mouseArt.after[0].scale-mouseArt.expectedScale)<.001,'cat keeps the same PSD scale as the character');
 assert.ok(mouseArt.mouseLabels.includes('L')&&mouseArt.mouseLabels.includes('R'),'hardware mouse remains visible');
 assert.ok(mouseArt.catLeft>=0,'full-size cat is not clipped at the window edge');
 assert.ok(mouseArt.after[0].x>mouseArt.before[0].x&&mouseArt.after[0].y>mouseArt.before[0].y,'cat follows mouse movement');
 assert.ok(mouseArt.mouseRight<mouseArt.keyboardLeft,'cat mouse stays clear of the keyboard');

 const restingMouse=await page.evaluate(()=>{const e=window.ditaPreview.engine;return{base:e.mouseBaseX,center:e.mouseBaseX+e.mouseOffsetX};});
 await page.mouse.move(800,300);await page.keyboard.down('a');
 const active=await drawn();
 assert.ok(active.some(s=>s.includes('current-layer-101.png')),'keyboard immediately restores active rig');
 assert.ok(active.every(s=>!/rest-layer-2(48|49|50)\.png/.test(s)),'typing hides the cat immediately');
 const activeMouse=await page.evaluate(()=>{const e=window.ditaPreview.engine;return{center:e.mouseBaseX+e.mouseOffsetX,gap:e.kbCenterX-e.kbWidth/2-(e.mouseBaseX+e.mouseOffsetX+18.5)};});
 assert.ok(activeMouse.center>restingMouse.center,'active mouse moves closer to keyboard than rest mouse');
 assert.ok(activeMouse.gap>=2.9&&activeMouse.gap<=13.1,'active mouse sits beside keyboard without overlapping');
 await page.locator('.stage').screenshot({path:artifact('dita-active-no-cat.png')});
 await page.clock.runFor(6100);
 assert.ok((await drawn()).every(s=>!isRestBody(s)),'holding a key prevents rest');
 await page.keyboard.up('a');await page.clock.runFor(6100);await drawn();
 assert.equal(await page.evaluate(()=>window.ditaPreview.engine.mouseBaseX),restingMouse.base,'rest mouse returns to its separate farther position');
 assert.deepEqual(errors,[]);
 console.log('PASS keyboard-only 6s rest, entire new clothes/body/tuft, tracking eyes, happy mouth, immediate keyboard return and held-key guard.');
}finally{await browser.close();}

// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { launchBrowser, artifact, baseURL } from './helpers/browser.mjs';
import assert from 'node:assert/strict';
const browser=await launchBrowser();
try{
 const page=await browser.newPage({viewport:{width:1250,height:1000}});
 await page.goto(`${baseURL}/dita-preview.html?character=dita`);
 await page.waitForFunction(()=>window.ditaPreview?.engine.ditaRenderer?.ready&&window.ditaPreview.engine.chuniaochuang?.ready);
 for(const character of ['dita','chuniaochuang']){
  await page.selectOption('#character',character);
  for(const layout of ['65','108'])for(const scale of [.5,1,1.2]){
   const result=await page.evaluate(({layout,scale})=>{
    const e=window.ditaPreview.engine;e.setKeyboardConfig(layout,'cat');e.renderScale=scale;
    e.chuniaochuangState.petUntil=-Infinity;
    const bounds=e.getPettingLogicalBounds(),{w,h}=e.getLogicalSize();
    const y=(bounds.top+bounds.bottom)/2;
    const x=bounds.left+6;
    const send=px=>{const p=e.logicalToCssPoint(px,y),r=document.querySelector('#pet').getBoundingClientRect();e.onViewportCursor(p.x/r.width,p.y/r.height,false);};
    const outside=e.hitTestCatZoneLogical(x,y)!=='head';
    send(x);send(x+30);send(x);
    const s=e.chuniaochuangState,point={...s.cursor},happy=s.isPetting(performance.now());
    const ctx=document.querySelector('#pet').getContext('2d'),draw=ctx.drawImage;let hotspot=null;
    ctx.drawImage=function(...args){if(args[0]?.src?.includes('pet-hand')){const m=this.getTransform();hotspot={x:m.a*(args[1]+9)+m.c*(args[2]+9)+m.e,y:m.b*(args[1]+9)+m.d*(args[2]+9)+m.f};}return draw.apply(this,args);};e.render();ctx.drawImage=draw;
    const t=e.getViewportTransform(),expected={x:t.offsetX+x*t.uniformScale,y:t.offsetY+y*t.uniformScale};
    send(bounds.left-25);const stopped=!s.isPetting(performance.now());
    return {outside,happy,point,x,y,hotspot,expected,stopped};
   },{layout,scale});
   assert.ok(result.outside&&result.happy,`${character} ${layout} ${scale}: back-and-forth beyond silhouette triggers petting`);
   assert.ok(Math.hypot(result.point.x-result.x,result.point.y-result.y)<.001,'native viewport coordinates map exactly to the character');
   assert.ok(result.hotspot&&Math.hypot(result.hotspot.x-result.expected.x,result.hotspot.y-result.expected.y)<.01,'drawn pet hand hotspot follows actual cursor');
   assert.ok(result.stopped,'leaving the extended head area stops petting');
  }
 }
 console.log('PASS both characters/layouts/scales: extended pet zone, native cursor conversion and pet-hand alignment.');
}finally{await browser.close();}

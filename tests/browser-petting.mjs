// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { launchBrowser, baseURL } from './helpers/browser.mjs';
import assert from 'node:assert/strict';
const browser=await launchBrowser();
try{
 const page=await browser.newPage({viewport:{width:1250,height:1000}});
 await page.goto(`${baseURL}/dita-preview.html?character=dita`);
 await page.waitForFunction(()=>window.ditaPreview?.engine.ditaRenderer?.ready&&window.ditaPreview.engine.chuniaochuang?.ready);
 for(const character of ['dita','chuniaochuang']){
  await page.selectOption('#character',character);
  for(const layout of ['65','108'])for(const scale of [.5,1,1.2]){
   const result=await page.evaluate(({character,layout,scale})=>{
    const e=window.ditaPreview.engine;e.setKeyboardConfig(layout,'cat');e.renderScale=scale;
    e.chuniaochuangState.petUntil=-Infinity;
    const bounds=e.getPettingLogicalBounds();
    const y=(bounds.top+bounds.bottom)/2;
    const x=bounds.left+6,right=bounds.right-6;
    const send=(px,py=y)=>{const p=e.logicalToCssPoint(px,py),r=document.querySelector('#pet').getBoundingClientRect();e.onViewportCursor(p.x/r.width,p.y/r.height,false);};
    const s=e.chuniaochuangState;
    const isPetting=()=>s.isPetting(performance.now());
    const reset=()=>send(x,bounds.top-25);
    const outside=e.hitTestCatZoneLogical(x,y)!=='head';
    reset();send(x);send(x+30);send(x);
    const sideOnly=isPetting();
    reset();send(x,bounds.top+2);send(right,bounds.top+2);send(x,bounds.top+2);
    const aboveCenter=isPetting();
    reset();send(x);send(right);
    const oneWay=isPetting();
    send(right-15);
    const shortReturn=isPetting();
    send(x);
    const point={...s.cursor},happy=isPetting();
    const ctx=document.querySelector('#pet').getContext('2d'),draw=ctx.drawImage;let hotspot=null;
    ctx.drawImage=function(...args){if(args[0]?.src?.includes('pet-hand')){const m=this.getTransform();hotspot={x:m.a*(args[1]+9)+m.c*(args[2]+9)+m.e,y:m.b*(args[1]+9)+m.d*(args[2]+9)+m.f};}return draw.apply(this,args);};e.render();ctx.drawImage=draw;
    const t=e.getViewportTransform(),expected={x:t.offsetX+x*t.uniformScale,y:t.offsetY+y*t.uniformScale};
    send(bounds.left-25);const stopped=!s.isPetting(performance.now());
    const headRadius=(bounds.bottom-bounds.top)/2*(character==='dita'?285/250:500/580);
    return {outside,happy,sideOnly,aboveCenter,oneWay,shortReturn,point,x,y,hotspot,expected,stopped,padding:(right-x)/2-headRadius};
   },{character,layout,scale});
   assert.equal(result.sideOnly,false,`${character} ${layout} ${scale}: movement entirely to one side cannot trigger petting`);
   assert.equal(result.aboveCenter,false,'sweeps above the head center cannot trigger petting');
   assert.equal(result.oneWay,false,'one crossing cannot trigger petting');
   assert.equal(result.shortReturn,false,'reversing outside the center cannot trigger petting');
   assert.ok(result.outside&&result.happy,`${character} ${layout} ${scale}: long sampled sweeps across the center trigger petting`);
   assert.ok(result.padding>=50,'both endpoints have more room outside the silhouette');
   assert.ok(Math.hypot(result.point.x-result.x,result.point.y-result.y)<.001,'native viewport coordinates map exactly to the character');
   assert.ok(result.hotspot&&Math.hypot(result.hotspot.x-result.expected.x,result.hotspot.y-result.expected.y)<.01,'drawn pet hand hotspot follows actual cursor');
   assert.ok(result.stopped,'leaving the extended head area stops petting');
  }
 }
 console.log('PASS both characters/layouts/scales: extended pet zone, native cursor conversion and pet-hand alignment.');
}finally{await browser.close();}

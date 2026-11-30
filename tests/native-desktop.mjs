// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { artifact, projectRoot } from './helpers/browser.mjs';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';

const profile=artifact('native-profile');
mkdirSync(profile,{recursive:true});
const legacy=`${profile}/kuro-cat-pet/settings.json`;
mkdirSync(`${profile}/kuro-cat-pet`,{recursive:true});
const legacySettings=existsSync(legacy)?JSON.parse(readFileSync(legacy)):{
  x:null,y:null,scale:1,alwaysOnTop:true,clickThroughLocked:false,
  showKeyBubbles:true,soundEnabled:true,autostart:false,
};
legacySettings.catBreed='black';legacySettings.renderMode='3d';
writeFileSync(legacy,JSON.stringify(legacySettings));
const app=spawn(process.env.CELLZ_APP_PATH??resolve(projectRoot,'src-tauri/target/release/KuroCat.exe'),[],{
  windowsHide:true,stdio:['ignore','ignore','pipe'],env:{...process.env,APPDATA:profile,LOCALAPPDATA:profile,
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-port=9225',
    WEBVIEW2_USER_DATA_FOLDER:`${profile}/webview`},
});
app.stderr.on('data',data=>{if(data.toString().includes('hook installation'))console.log(data.toString().trim());});
let browser;
try {
  let endpoint;
  for(let i=0;i<100;i++){
    if(app.exitCode!==null)throw new Error(`Desktop app exited ${app.exitCode}`);
    try{endpoint=await(await fetch('http://127.0.0.1:9225/json/version')).json();if(endpoint.webSocketDebuggerUrl)break;}catch{}
    await new Promise(r=>setTimeout(r,200));
  }
  assert.ok(endpoint?.webSocketDebuggerUrl,'native WebView2 should start');
  browser=await chromium.connectOverCDP(endpoint.webSocketDebuggerUrl);
  const context=browser.contexts()[0];
  let main;
  for(let i=0;i<100;i++){
    main=context.pages().find(p=>p.url().includes('tauri.localhost')&&!p.url().includes('menu.html'));
    if(main)break;
    await new Promise(r=>setTimeout(r,100));
  }
  assert.ok(main,'native pet window should load bundled content');
  const errors=[];
  main.on('pageerror',e=>errors.push(e.message));
  await main.waitForFunction(()=>window.__TAURI_INTERNALS__);
  const migrated=await main.evaluate(()=>window.__TAURI_INTERNALS__.invoke('get_settings'));
  assert.equal(migrated.catBreed,'dita');assert.equal(migrated.renderMode,'2d');
  const cats=await main.evaluate(()=>window.__TAURI_INTERNALS__.invoke('get_cats'));
  assert.equal(cats.length,2);assert.ok(cats.some(c=>c.id==='dita')&&cats.some(c=>c.id==='chuniaochuang'));
  await main.evaluate(async()=>{
    const api=window.__TAURI_INTERNALS__;
    const settings=await api.invoke('get_settings');
    await api.invoke('update_settings',{patch:{...settings,catBreed:'dita',keyboardLayout:'65',scale:1,typingSoundEnabled:true,mouseSoundEnabled:true,
      keyboardTone:'gravastar-v75',mouseTone:'gateron-red',manualPrivacy:false,clickThroughLocked:false}});
    window.__nativeEvents=[];
    const handler=api.transformCallback(event=>window.__nativeEvents.push(event.payload));
    await api.invoke('plugin:event|listen',{event:'kuro-input',target:{kind:'Any'},handler});
    await api.invoke('open_context_menu');
  });
  let menu;
  for(let i=0;i<100;i++){
    menu=context.pages().find(p=>p.url().includes('menu.html'));
    if(menu)break;
    await new Promise(r=>setTimeout(r,100));
  }
  assert.ok(menu,'native settings window should open');
  menu.on('pageerror',e=>errors.push(e.message));
  await menu.locator('[data-breed="dita"]').waitFor();
  const resized=await menu.evaluate(async()=>{
    const invoke=window.__TAURI_INTERNALS__.invoke;
    const call=(name,value)=>invoke(`plugin:window|${name}`,{label:'menu',value});
    const position=await call('outer_position');
    const size=await call('inner_size');
    await call('set_position',{Physical:{x:position.x+16,y:position.y+16}});
    await call('set_size',{Physical:{width:size.width-80,height:size.height-70}});
    return {position,size,decorated:await call('is_decorated'),resizable:await call('is_resizable')};
  });
  assert.ok(resized.decorated&&resized.resizable,'settings uses the system title bar and resize border');
  const assertWindowGeometry=()=>menu.evaluate(async()=>{
    const api=window.__TAURI_INTERNALS__;
    return {
      position:await api.invoke('plugin:window|outer_position',{label:'menu'}),
      size:await api.invoke('plugin:window|inner_size',{label:'menu'}),
    };
  });
  const updated=await assertWindowGeometry();
  assert.notDeepEqual(updated.position,resized.position,'settings window moves independently');
  assert.notEqual(updated.size.width,resized.size.width,'settings window width changes');
  assert.notEqual(updated.size.height,resized.size.height,'settings window height changes');
  await menu.evaluate(()=>window.__TAURI_INTERNALS__.invoke('close_context_menu'));
  await main.evaluate(()=>window.__TAURI_INTERNALS__.invoke('open_context_menu'));
  assert.deepEqual(await assertWindowGeometry(),updated,'reopening preserves the chosen window geometry');
  const cursors=await main.evaluate(()=>{
    const c=document.querySelector('#pet-canvas');c.classList.add('pet-hover');c.style.cursor='';
    const hover=decodeURIComponent(getComputedStyle(c).cursor);
    c.dispatchEvent(new MouseEvent('mousedown',{button:0,clientX:100,clientY:150,bubbles:true}));
    const pressed=decodeURIComponent(getComputedStyle(c).cursor),active=c.classList.contains('pet-pressed');
    window.dispatchEvent(new MouseEvent('mouseup',{button:0,clientX:100,clientY:150}));
    return {hover,pressed,active,released:!c.classList.contains('pet-pressed')};
  });
  assert.ok(cursors.hover.includes('#fff'),'hover hand is white');
  assert.ok(cursors.active&&cursors.pressed.includes('grabbing'),'press immediately shows grabbing cursor');
  assert.ok(cursors.released,'quick tap releases grabbing cursor');
  await menu.locator('[data-breed="dita"]').waitFor();
  for(const id of ['dita','chuniaochuang']){
    await menu.locator(`[data-breed="${id}"]`).click();
    await main.waitForFunction(async id=>(await window.__TAURI_INTERNALS__.invoke('get_settings')).catBreed===id,id);
    await main.waitForTimeout(1000);
    const pixels=await main.locator('#pet-canvas').evaluate(canvas=>{
      const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      let visible=0,pink=0;
      for(let i=0;i<data.length;i+=4){if(data[i+3]>100)visible++;if(data[i]>150&&data[i+1]<200&&data[i+2]>130&&data[i+3]>100)pink++;}
      return {visible,pink};
    });
    assert.ok(pixels.visible>1000&&pixels.pink>100,`${id} must actually render its artwork in the native canvas`);
    await main.screenshot({path:artifact(`native-${id}.png`),omitBackground:true});
    assert.equal(await menu.locator('.tail-section').isVisible(),false);
  }
  assert.equal(await menu.locator('[data-dita="keyboardTone"] option').count(),5);
  assert.equal(await menu.locator('[data-dita="mouseTone"] option').count(),3);
  await menu.locator('[data-breed="dita"]').click();
  await menu.screenshot({path:artifact('native-settings.png')});
  // Installation checks cover rendering and settings. The precise synthetic petting
  // check is opt-in here because live OS cursor events can overwrite its payloads.
  if (!process.argv.includes('--graphics-only')) {
  await main.waitForTimeout(500);
  const handPosition=await main.evaluate(async()=>{
    const api=window.__TAURI_INTERNALS__,c=document.querySelector('#pet-canvas');
    const width=c.width,height=c.height;
    // In the fixed 65-key/100% profile this is left of the artwork, inside the wider petting zone.
    const x=.27,y=.40;
    const ctx=c.getContext('2d'),draw=ctx.drawImage;let hand=null;
    ctx.drawImage=function(...args){
      if(args[0]?.src?.includes('pet-hand')){const m=this.getTransform();hand={x:m.a*(args[1]+9)+m.c*(args[2]+9)+m.e,y:m.b*(args[1]+9)+m.d*(args[2]+9)+m.f};}
      return draw.apply(this,args);
    };
    try{
      const send=viewportX=>api.invoke('plugin:event|emit',{event:'kuro-cursor',payload:{relX:0,relY:0,viewportX,viewportY:y,overCat:true,insideWindow:true,altOverride:false}});
      await send(x);await send(.65);await send(x);
      await new Promise(r=>setTimeout(r,140));
      return {hand,expected:{x:x*width,y:y*height},cursor:c.style.cursor};
    }finally{ctx.drawImage=draw;}
  });
  assert.equal(handPosition.cursor,'none','a return across the head center shows the drawn pet hand');
  assert.ok(handPosition.hand&&Math.hypot(handPosition.hand.x-handPosition.expected.x,handPosition.hand.y-handPosition.expected.y)<1,'native pet hand aligns with actual window cursor');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: native bundled app renders both characters, settings persist, five keyboard and three mouse tones available.');
} finally {
  if(browser)await browser.close();
  app.kill();
}

// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { launchBrowser, artifact, baseURL } from './helpers/browser.mjs';
import assert from 'node:assert/strict';
const browser=await launchBrowser();
const page=await browser.newPage({viewport:{width:1050,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(`${baseURL}/menu.html`);
 await page.waitForSelector('[data-breed="dita"]');
 assert.ok((await page.locator('#menu-header').innerText()).includes('cell.z'));
 await page.locator('[data-tab="interact"]').click();
 assert.equal(await page.locator('[data-kborient="cat"]').innerText(),'面向角色');
 assert.equal(await page.locator('[data-tailmode]').count(),0);
 assert.equal(await page.locator('.tail-section').count(),0);
 assert.equal(await page.locator('[data-action="toggle-privacy"]').count(),0);
 await page.locator('[data-kblayout="108"]').click();
 assert.ok((await page.locator('[data-kblayout="108"]').getAttribute('class')).includes('active'));
 await page.screenshot({path:artifact('cellz-settings.png')});
 assert.deepEqual(errors,[]);
 console.log('PASS cell.z branding, character-facing label, removed tail/privacy controls, remaining keyboard options work.');
}finally{await browser.close();}

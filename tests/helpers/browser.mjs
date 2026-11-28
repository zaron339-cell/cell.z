// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot=fileURLToPath(new URL('../../',import.meta.url));
export const baseURL=(process.env.CELLZ_TEST_URL??'http://127.0.0.1:1420').replace(/\/$/,'');
export function artifact(name){
 const path=resolve(projectRoot,'.cache','tests',name);
 mkdirSync(resolve(path,'..'),{recursive:true});return path;
}
export function launchBrowser(){
 const installed=process.platform==='win32'?[join(process.env.PROGRAMFILES??'C:/Program Files','Google/Chrome/Application/chrome.exe'),join(process.env['PROGRAMFILES(X86)']??'C:/Program Files (x86)','Microsoft/Edge/Application/msedge.exe')].find(existsSync):undefined;
 return chromium.launch({executablePath:process.env.CELLZ_CHROME_PATH??installed,headless:true});
}

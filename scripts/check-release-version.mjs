// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function checkReleaseVersion(root, tag) {
  const json = path => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
  const version = json('package.json').version;
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Expected a stable x.y.z version');
  const lock = json('package-lock.json');
  const cargo = readFileSync(resolve(root, 'src-tauri/Cargo.toml'), 'utf8');
  const rustVersion = cargo.split(/^\[/m).find(section => section.startsWith('package]'))?.match(/^version\s*=\s*"([^"]+)"/m)?.[1];
  const cargoLock = readFileSync(resolve(root, 'src-tauri/Cargo.lock'), 'utf8');
  const lockedRustVersion = cargoLock.split('[[package]]').find(section => /^name\s*=\s*"kuro-cat-pet"/m.test(section))?.match(/^version\s*=\s*"([^"]+)"/m)?.[1];
  for (const other of [json('src-tauri/tauri.conf.json').version, rustVersion, lockedRustVersion, lock.version, lock.packages[''].version]) {
    if (other !== version) throw new Error(`Version mismatch: expected ${version}, found ${other}`);
  }
  if (tag && tag !== `v${version}`) throw new Error(`Tag must be v${version}, received ${tag}`);
  return version;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(checkReleaseVersion(resolve(fileURLToPath(new URL('../', import.meta.url))), process.argv[2]));
}

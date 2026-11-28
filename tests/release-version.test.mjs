// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 zaron339-cell
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkReleaseVersion } from '../scripts/check-release-version.mjs';

test('release versions must agree across the tag, app, Rust and npm lockfile', () => {
  const root = mkdtempSync(join(tmpdir(), 'cellz-release-'));
  const json = (file, data) => writeFileSync(join(root, file), JSON.stringify(data));
  try {
    mkdirSync(join(root, 'src-tauri'));
    json('package.json', {version:'1.0.0'});
    json('package-lock.json', {version:'1.0.0', packages:{'':{version:'1.0.0'}}});
    json('src-tauri/tauri.conf.json', {version:'1.0.0'});
    writeFileSync(join(root, 'src-tauri/Cargo.toml'), '[package]\nname = "test"\nversion = "1.0.0"\n[dependencies]\n');
    writeFileSync(join(root, 'src-tauri/Cargo.lock'), '[[package]]\nname = "kuro-cat-pet"\nversion = "1.0.0"\n');
    assert.equal(checkReleaseVersion(root, 'v1.0.0'), '1.0.0');
    assert.equal(checkReleaseVersion(root), '1.0.0');
    for (const tag of ['v1.0.1', 'main', 'v1.0.0-beta.1']) assert.throws(() => checkReleaseVersion(root, tag), /Tag must/);
    json('src-tauri/tauri.conf.json', {version:'1.0.1'});
    assert.throws(() => checkReleaseVersion(root, 'v1.0.0'), /Version mismatch/);
    json('src-tauri/tauri.conf.json', {version:'1.0.0'});
    json('package-lock.json', {version:'1.0.0', packages:{'':{version:'1.0.1'}}});
    assert.throws(() => checkReleaseVersion(root), /Version mismatch/);
  } finally { rmSync(root, {recursive:true, force:true}); }
});

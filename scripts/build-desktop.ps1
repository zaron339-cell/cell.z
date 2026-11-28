# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
$ErrorActionPreference='Stop'
$sourceRoot=Split-Path -Parent $PSScriptRoot
$projectRoot=Split-Path -Parent $sourceRoot
$localCargo=Join-Path $projectRoot 'tools/rust/cargo'
if (Test-Path -LiteralPath (Join-Path $localCargo 'bin/cargo.exe')) {
  $env:RUSTUP_HOME=Join-Path $projectRoot 'tools/rust/rustup'
  $env:CARGO_HOME=$localCargo
  $env:PATH=(Join-Path $localCargo 'bin')+';'+$env:PATH
}
Push-Location $sourceRoot
try {
  npm run tauri:build -- --no-bundle
  if($LASTEXITCODE -ne 0){throw 'Desktop build failed'}
  $outputDir=Join-Path $sourceRoot 'dist-desktop'
  New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
  Copy-Item -LiteralPath (Join-Path $sourceRoot 'src-tauri/target/release/KuroCat.exe') -Destination (Join-Path $outputDir 'cell.z.exe') -Force
  Copy-Item -LiteralPath (Join-Path $sourceRoot 'src-tauri/icons/icon.ico') -Destination (Join-Path $outputDir 'cell.z.ico') -Force
  foreach($name in @('LICENSE','NOTICE.md','README.md')) {Copy-Item -LiteralPath (Join-Path $sourceRoot $name) -Destination $outputDir -Force}
  Copy-Item -LiteralPath (Join-Path $sourceRoot 'LICENSES') -Destination $outputDir -Recurse -Force
}
finally { Pop-Location }

# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
param(
  [string]$BundleDir = "$PSScriptRoot/../src-tauri/target/release/bundle/nsis",
  [string]$OutputDir = "$PSScriptRoot/../dist-release"
)
$ErrorActionPreference = 'Stop'
$installers = @(Get-ChildItem -LiteralPath $BundleDir -Filter '*-setup.exe' -File)
if ($installers.Count -ne 1) { throw "Expected exactly one NSIS installer; found $($installers.Count) in $BundleDir" }
$bytes = [IO.File]::ReadAllBytes($installers[0].FullName)
if ($bytes.Length -lt 1024 -or $bytes[0] -ne 0x4d -or $bytes[1] -ne 0x5a) { throw 'Invalid Windows installer' }
New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
$asset = Join-Path $OutputDir 'cell.z-windows-x64-setup.exe'
Copy-Item -LiteralPath $installers[0].FullName -Destination $asset -Force
$hash = (Get-FileHash -LiteralPath $asset -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $OutputDir 'cell.z-windows-x64-SHA256SUMS.txt'), "$hash  cell.z-windows-x64-setup.exe`n")
Write-Output "Prepared $asset ($($bytes.Length) bytes)"

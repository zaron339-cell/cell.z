# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
param(
  [string]$Installer = "$PSScriptRoot/../dist-release/cell.z-windows-x64-setup.exe",
  [string]$InstallDir = "$PSScriptRoot/../.cache/install-smoke"
)
$ErrorActionPreference = 'Stop'
$setup = (Resolve-Path -LiteralPath $Installer).Path
$destination = [IO.Path]::GetFullPath($InstallDir)
if (Get-Process KuroCat,'cell.z' -ErrorAction SilentlyContinue) { throw 'Close the running KuroCat/cell.z instance before testing installation.' }
if (Test-Path -LiteralPath $destination) { throw "Use a fresh installation directory: $destination" }
# NSIS requires /D to be the final argument, with no surrounding quotes.
$process = Start-Process -FilePath $setup -ArgumentList "/S /D=$destination" -WindowStyle Hidden -PassThru
if (-not $process.WaitForExit(180000)) { $process.Kill(); throw 'Installer timed out' }
if ($process.ExitCode -ne 0) { throw "Installer exited with $($process.ExitCode)" }
foreach ($notice in @('LICENSE', 'NOTICE.md', 'LICENSES/KuroCat-MIT.txt', 'LICENSES/PolyForm-Noncommercial-1.0.0.txt', 'LICENSES/ARTWORK.md')) {
  if (-not (Test-Path -LiteralPath (Join-Path $destination $notice))) { throw "Installed notice missing: $notice" }
}
$app = @(Get-ChildItem -LiteralPath $destination -Filter '*.exe' -File | Where-Object Name -NotMatch '(?i)uninstall')
if ($app.Count -ne 1) { throw "Expected one installed app, found $($app.Count)" }
$env:CELLZ_APP_PATH = $app[0].FullName
if ($env:GITHUB_ENV) { "CELLZ_APP_PATH=$($app[0].FullName)" | Out-File -FilePath $env:GITHUB_ENV -Encoding utf8 -Append }
Write-Output "PASS: installer completed and installed app plus license notices: $($app[0].FullName)"

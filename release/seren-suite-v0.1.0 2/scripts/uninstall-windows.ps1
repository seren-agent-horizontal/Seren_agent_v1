$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PackageRoot = Resolve-Path (Join-Path $ScriptDir "..")
$InstallRoot = if ($env:SEREN_SUITE_INSTALL_ROOT) { $env:SEREN_SUITE_INSTALL_ROOT } else { Join-Path $env:LOCALAPPDATA "seren-suite" }
$SerenHome = Join-Path $env:USERPROFILE ".seren"
$BinPath = Join-Path $InstallRoot "bin\\seren-suite.cmd"

Write-Host "Removing Seren Suite..."

if (Test-Path $InstallRoot) {
  Remove-Item -Recurse -Force $InstallRoot
}

node (Join-Path $PackageRoot "scripts/cleanup-seren.mjs") $SerenHome

Write-Host "Removed install root: $InstallRoot"
Write-Host "Launcher removed with install root: $BinPath"
Write-Host "Updated Seren config: $(Join-Path $SerenHome '.seren.json')"

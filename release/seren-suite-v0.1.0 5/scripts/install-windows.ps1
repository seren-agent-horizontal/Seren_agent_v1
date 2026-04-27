$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PackageRoot = Resolve-Path (Join-Path $ScriptDir "..")
$DefaultInstallRoot = Join-Path $env:LOCALAPPDATA "seren-suite"
$InstallRoot = if ($env:SEREN_SUITE_INSTALL_ROOT) { $env:SEREN_SUITE_INSTALL_ROOT } else { $DefaultInstallRoot }
$SerenHome = Join-Path $env:USERPROFILE ".seren"
$BinDir = Join-Path $InstallRoot "bin"

Write-Host "Installing Seren Suite for Windows x64"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Missing dependency: node"
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw "Missing dependency: npm"
}
if (-not (Get-Command bun -ErrorAction SilentlyContinue)) {
  throw "Missing dependency: bun"
}

if (Test-Path $InstallRoot) {
  Remove-Item -Recurse -Force $InstallRoot
}
New-Item -ItemType Directory -Force -Path $InstallRoot | Out-Null

Copy-Item -Recurse -Force (Join-Path $PackageRoot "apps") $InstallRoot
Copy-Item -Recurse -Force (Join-Path $PackageRoot "data") $InstallRoot
Copy-Item -Recurse -Force (Join-Path $PackageRoot "config") $InstallRoot
Copy-Item -Recurse -Force (Join-Path $PackageRoot "docs") $InstallRoot
Copy-Item -Force (Join-Path $PackageRoot "README.md") $InstallRoot

Push-Location (Join-Path $InstallRoot "apps/new-seren-wiki-mcp")
npm install --omit=dev
Pop-Location

Push-Location (Join-Path $InstallRoot "apps/seren-framework")
bun install
Pop-Location

node (Join-Path $PackageRoot "scripts/configure-seren.mjs") $InstallRoot $SerenHome

New-Item -ItemType Directory -Force -Path $BinDir | Out-Null
@"
@echo off
bun "%INSTALL_ROOT%\\apps\\seren-framework\\dist\\cli.mjs" %*
"@.Replace("%INSTALL_ROOT%", $InstallRoot) | Set-Content -Encoding ASCII (Join-Path $BinDir "seren-suite.cmd")

Write-Host ""
Write-Host "Installed to: $InstallRoot"
Write-Host "Launcher: $(Join-Path $BinDir 'seren-suite.cmd')"
Write-Host "Seren config: $(Join-Path $SerenHome '.seren.json')"

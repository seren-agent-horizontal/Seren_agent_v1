$ErrorActionPreference = "Stop"

$InstallRoot = if ($env:SEREN_SUITE_INSTALL_ROOT) { $env:SEREN_SUITE_INSTALL_ROOT } else { Join-Path $env:LOCALAPPDATA "seren-suite" }
$SerenHome = Join-Path $env:USERPROFILE ".seren"
$BinPath = Join-Path $InstallRoot "bin\\seren-suite.cmd"

Write-Host "Checking Seren Suite installation..."

if (-not (Test-Path (Join-Path $InstallRoot "apps/seren-framework/dist/cli.mjs"))) { throw "Missing seren-framework dist" }
if (-not (Test-Path (Join-Path $InstallRoot "apps/new-seren-wiki-mcp/dist/apps/mcp-server/src/index.js"))) { throw "Missing new-seren-wiki-mcp dist" }
if (-not (Test-Path (Join-Path $InstallRoot "data/my-wiki/wiki/layers.md"))) { throw "Missing seeded wiki" }
if (-not (Test-Path (Join-Path $SerenHome ".seren.json"))) { throw "Missing Seren user config" }
if (-not (Test-Path $BinPath)) { throw "Missing launcher" }

$ConfigRaw = Get-Content (Join-Path $SerenHome ".seren.json") -Raw
if ($ConfigRaw -notmatch '"new-seren-wiki-mcp"') { throw "Missing new-seren-wiki-mcp entry in Seren config" }

Write-Host "OK  seren-framework dist present"
Write-Host "OK  new-seren-wiki-mcp dist present"
Write-Host "OK  seeded wiki present"
Write-Host "OK  user-level Seren MCP config present"
Write-Host "OK  launcher present at $BinPath"

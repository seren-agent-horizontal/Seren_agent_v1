# Seren Suite v0.1.0

Portable installation bundle for:

- `seren-framework`
- `new-seren-wiki-mcp`
- seeded `my-wiki` knowledge base

Supported targets:

- macOS Apple Silicon (`arm64`)
- macOS Intel (`x64`)
- Linux `x64`
- Linux `arm64`
- Windows `x64`

## What This Bundle Installs

- A local copy of the custom Seren CLI framework
- A local copy of the structured wiki MCP server
- A local seeded wiki data directory
- A user-level Seren MCP entry for `new-seren-wiki-mcp`

## Prerequisites

- `Node.js >= 20`
- `npm`
- `bun >= 1.1`

Optional but recommended:

- `Qdrant`
- `Neo4j`

The packaged system can still run in degraded local mode without Qdrant / Neo4j.

## Layout

```text
seren-suite-v0.1.0/
├── apps/
│   ├── seren-framework/
│   └── new-seren-wiki-mcp/
├── data/
│   └── my-wiki/
├── config/
├── docs/
└── scripts/
```

## Install

### macOS

```bash
./scripts/install-macos.sh
```

### Linux

```bash
./scripts/install-linux.sh
```

### Windows PowerShell

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\install-windows.ps1
```

## After Install

Start the custom Seren shell with:

- macOS / Linux:

```bash
~/.local/bin/seren-suite
```

- Windows:

```powershell
%LOCALAPPDATA%\seren-suite\bin\seren-suite.cmd
```

The installer also registers `new-seren-wiki-mcp` in the target user's `~/.seren/.seren.json`.

## Verify Install

### macOS / Linux

```bash
./scripts/verify-install-unix.sh
```

### Windows PowerShell

```powershell
.\scripts\verify-install-windows.ps1
```

## Uninstall

### macOS / Linux

```bash
./scripts/uninstall-unix.sh
```

### Windows PowerShell

```powershell
.\scripts\uninstall-windows.ps1
```

## Notes

- This release bundle uses a sanitized config template. It does not ship the original author's session history.
- Runtime-generated skills will be written into the installing user's local `.seren/skills/generated/`.

## Included Docs

- `requirement.txt`
- `THIRD_PARTY_NOTICES.md`
- `docs/QUICKSTART.md`
- `docs/INSTALLATION.md`
- `docs/CONFIGURATION.md`
- `docs/PACKAGE_CONTENTS.md`
- `docs/RELEASE_NOTES.md`
- `docs/README.zh-CN.md`
- `docs/TROUBLESHOOTING.md`

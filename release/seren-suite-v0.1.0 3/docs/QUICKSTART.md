# Quick Start

## 1. Pick the right package

- macOS Apple Silicon: `seren-suite-v0.1.0-macos-arm64.tar.gz`
- macOS Intel: `seren-suite-v0.1.0-macos-x64.tar.gz`
- Linux x64: `seren-suite-v0.1.0-linux-x64.tar.gz`
- Linux arm64: `seren-suite-v0.1.0-linux-arm64.tar.gz`
- Windows x64: `seren-suite-v0.1.0-windows-x64.zip`

## 2. Install dependencies

You need:

- `Node.js >= 20`
- `npm`
- `bun >= 1.1`

## 3. Extract and install

### macOS

```bash
tar -xzf seren-suite-v0.1.0-macos-arm64.tar.gz
cd seren-suite-v0.1.0
./scripts/install-macos.sh
```

### Linux

```bash
tar -xzf seren-suite-v0.1.0-linux-x64.tar.gz
cd seren-suite-v0.1.0
./scripts/install-linux.sh
```

### Windows PowerShell

```powershell
Expand-Archive .\seren-suite-v0.1.0-windows-x64.zip
cd .\seren-suite-v0.1.0
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\install-windows.ps1
```

## 4. Verify

### macOS / Linux

```bash
./scripts/verify-install-unix.sh
```

### Windows

```powershell
.\scripts\verify-install-windows.ps1
```

## 5. Start Seren

### macOS / Linux

```bash
~/.local/bin/seren-suite
```

### Windows

```powershell
%LOCALAPPDATA%\seren-suite\bin\seren-suite.cmd
```

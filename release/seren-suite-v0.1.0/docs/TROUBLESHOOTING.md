# Troubleshooting

## `node` not found

Install Node.js 20 or newer and verify:

```bash
node -v
```

## `bun` not found

Install Bun 1.1 or newer and verify:

```bash
bun -v
```

## MCP server shows disconnected

Check:

1. `~/.seren/.seren.json` contains `new-seren-wiki-mcp`
2. the installed path still exists
3. the file exists:
   - `<installRoot>/apps/new-seren-wiki-mcp/dist/apps/mcp-server/src/index.js`

## Retrieval works but quality is degraded

This usually means Qdrant / Neo4j are not running. The package can still run in fallback mode, but retrieval quality will be lower.

Check these env vars:

- `QDRANT_URL`
- `NEO4J_HTTP_URL`
- `NEO4J_DATABASE`

## Install succeeded but launcher is missing

Check:

- macOS / Linux: `~/.local/bin/seren-suite`
- Windows: `%LOCALAPPDATA%\\seren-suite\\bin\\seren-suite.cmd`

Then run the verify script again.

## Need to remove the package cleanly

Use:

- macOS / Linux: `./scripts/uninstall-unix.sh`
- Windows: `.\scripts\uninstall-windows.ps1`

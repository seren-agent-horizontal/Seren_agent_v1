# Installation Notes

## Runtime Model Wiring

The packaged installer registers `new-seren-wiki-mcp` with:

- `SEREN_INHERIT_MODEL_RUNTIME=true`
- `SEREN_WIKI_ROOT=<installRoot>/data/my-wiki/wiki`
- `SEREN_RAW_ROOT=<installRoot>/data/my-wiki/raw`
- `SEREN_EMBEDDING_MODE=auto`

This keeps the installed MCP server aligned with the custom Seren CLI:

- embedding API when available
- LLM fingerprint when only the chat model is available
- lexical fallback otherwise

## Optional Services

The bundle runs without external databases, but the following improve retrieval quality:

- `Qdrant`
- `Neo4j`

Override these with env vars before starting Seren:

- `QDRANT_URL`
- `QDRANT_COLLECTION`
- `NEO4J_HTTP_URL`
- `NEO4J_DATABASE`
- `NEO4J_USERNAME`
- `NEO4J_PASSWORD`

## Verify and Remove

- macOS / Linux:
  - verify: `./scripts/verify-install-unix.sh`
  - uninstall: `./scripts/uninstall-unix.sh`
- Windows:
  - verify: `.\scripts\verify-install-windows.ps1`
  - uninstall: `.\scripts\uninstall-windows.ps1`

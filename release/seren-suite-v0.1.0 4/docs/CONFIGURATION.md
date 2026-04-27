# Configuration

## User-level Seren config

The installer writes a user-level MCP entry into:

- macOS / Linux: `~/.seren/.seren.json`
- Windows: `%USERPROFILE%\\.seren\\.seren.json`

The registered MCP server is:

- `new-seren-wiki-mcp`

## Default MCP env wiring

- `SEREN_INHERIT_MODEL_RUNTIME=true`
- `SEREN_WIKI_ROOT=<installRoot>/data/my-wiki/wiki`
- `SEREN_RAW_ROOT=<installRoot>/data/my-wiki/raw`
- `SEREN_EMBEDDING_MODE=auto`

## Optional env overrides

You can set these before launching Seren:

- `SEREN_SUITE_INSTALL_ROOT`
- `QDRANT_URL`
- `QDRANT_COLLECTION`
- `QDRANT_VECTOR_SIZE`
- `NEO4J_HTTP_URL`
- `NEO4J_DATABASE`
- `NEO4J_USERNAME`
- `NEO4J_PASSWORD`
- `SEREN_EMBEDDING_MODE`

## Embedding behavior

Priority order:

1. Real embedding API
2. LLM fingerprint
3. Local lexical fallback

This is controlled by the combination of Seren runtime credentials and `SEREN_EMBEDDING_MODE`.

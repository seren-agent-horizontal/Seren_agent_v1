# Release Notes

## v0.1.0

Initial portable distribution bundle containing:

- custom `seren-framework`
- `new-seren-wiki-mcp`
- seeded `my-wiki` data
- platform install scripts
- verify and uninstall scripts
- sanitized user-level Seren MCP config template

### Included runtime behavior

- per-turn harness-side structured wiki pretool injection
- automatic turn artifact persistence
- automatic synthesis persistence
- automatic project skill generation
- five-layer wiki knowledge base layout

### Packaging notes

- bundle is source-plus-build distribution, not a fully static native binary
- target machine still requires `node`, `npm`, and `bun`
- user-specific analytics/session history are not included

---
name: Teacher Agent Platform implementation playbook
description: Reusable implementation workflow for Teacher Agent Platform.
when_to_use: Use when a new project resembles Teacher Agent Platform and needs a proven implementation sequence.
user-invocable: true
---

Follow this implementation pattern for Teacher Agent Platform.

## Steps
1. Wire the new-seren-wiki-mcp server into Seren user-level MCP config.
2. Force per-turn structured wiki pretool execution in the harness.
3. Optimize the mandatory pretool path with pretool-fast retrieval.
4. Verify runtime mode, latency, and artifact persistence.

## Related Files
- src/query.ts
- src/services/mcp/client.ts
- apps/mcp-server/src/index.ts

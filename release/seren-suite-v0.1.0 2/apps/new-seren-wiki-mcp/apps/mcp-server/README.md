# MCP Server

This app is the thin MCP-facing layer.

It should not own:

- semantic chunking
- graph traversal details
- Qdrant retrieval logic
- Neo4j path logic
- evidence chain reasoning

It should only:

- validate tool inputs
- call the structured wiki service
- return structured results to the agent

## High-Level Tools

- `query_structured_wiki`
- `inspect_query_plan`
- `inspect_evidence_graph`
- `inspect_evidence_chain`
- `get_wiki_page`
- `save_wiki_synthesis`
- `reindex_wiki`

## CLI Entry Points

- `node dist/apps/mcp-server/src/cli.js reindex`
- `node dist/apps/mcp-server/src/cli.js query "<question>"`
- `node dist/apps/mcp-server/src/cli.js inspect-query-plan "<question>"`
- `node dist/apps/mcp-server/src/cli.js inspect-evidence-graph "<question>"`
- `node dist/apps/mcp-server/src/cli.js inspect-evidence-chain "<question>"`

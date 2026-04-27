# seren-wiki-mcp

Structured knowledge runtime and MCP facade for the upgraded `seren-wiki`.

## Goal

Keep the existing `seren agent` stable and externalize the upgraded retrieval stack as an independent knowledge system:

- `KAG` for query decomposition, domain control, and knowledge boundary control
- `Vector TopK` for primary candidate recall
- `PathRAG` for evidence-path validation between candidate nodes
- `HippoRAG` for multi-hop associative expansion
- `Evidence Graph` for structured evidence assembly
- `Cross-domain Validator` for conflict and consistency checks
- `Constrained Generator` for final answer generation

## Recommended Runtime Architecture

```text
User Query
  -> KAG Controller
  -> Retrieval Orchestrator
  -> Vector TopK
  -> Candidate Mapping
  -> PathRAG
  -> HippoRAG
  -> Evidence Graph
  -> Cross-domain Validator
  -> Constrained Generator
  -> MCP Response
```

## Repository Layout

```text
seren-wiki-mcp/
├── apps/
│   └── mcp-server/              # Thin MCP server; no heavy retrieval logic here
├── packages/
│   ├── knowledge-runtime/       # Ingest, chunking, embeddings, graph build
│   ├── orchestrator/            # Query plan, routing, retrieval orchestration
│   ├── service/                 # Structured wiki service facade
│   ├── shared/                  # Shared types/config/contracts
│   └── storage/                 # Qdrant, Neo4j, filesystem adapters
├── docs/
│   └── DEVELOPMENT_PLAN.md      # Final development flow and phased plan
└── vendor/
    └── VENDOR_SOURCES.md        # Third-party repositories to import/reuse
```

## System Boundaries

- `seren-framework` remains the stable agent shell.
- This repository owns the upgraded knowledge runtime.
- The agent integrates through MCP instead of linking retrieval logic into the agent core.

## Storage Plan

- Raw source of truth: existing `raw/` and `wiki/` repositories
- Vector store: `Qdrant`
- Graph store: `Neo4j`
- Operational metadata: `SQLite` first, upgradeable to `Postgres`

## MCP Contract

Expose only high-level tools:

- `query_structured_wiki`
- `inspect_query_plan`
- `inspect_evidence_graph`
- `inspect_evidence_chain`
- `inspect_runtime`
- `get_wiki_page`
- `save_wiki_synthesis`
- `reindex_wiki`

Do not expose low-level internal steps like router, reranker, or graph expansion as model-managed tools.

## Current Status

- Workspace created on `2026-04-27`
- Third-party GitHub repositories identified
- Direct `git clone` from this environment failed because `github.com` DNS resolution is blocked
- Vendor source trees extracted locally from zip archives under `vendor/`
- First-pass layered codebase scaffold implemented in TypeScript
- `Qdrant` / `Neo4j` / filesystem adapters implemented with local fail-open fallback
- Query boundary control implemented: off-scope questions now return insufficient-evidence instead of forced answers

## Local Usage

1. Build the project:

```bash
npm run build
```

2. Reindex the wiki:

```bash
npm run reindex
```

3. Inspect the active runtime:

```bash
npm run runtime:info
```

4. Query the structured wiki:

```bash
npm run query -- "What should the first international trade MVP focus on?"
```

5. Inspect the retrieval plan:

```bash
npm run inspect:plan -- "What should the first international trade MVP focus on?"
```

6. Run the MCP-facing server:

```bash
npm run start:mcp
```

The server also accepts one-line JSON requests over stdin:

```json
{"tool":"query_structured_wiki","args":{"queryId":"demo-1","query":"What should the first international trade MVP focus on?","allowedSources":["wiki"]}}
```

## Model and Embedding Modes

`seren-wiki-mcp` is designed to inherit model credentials from the environment that launches it. In practice that means `seren-framework` can start this MCP server and provide the same provider credentials through env vars.

Supported modes:

- `SEREN_EMBEDDING_MODE=api`
  Uses a real embedding endpoint. Recommended when you have an embedding-capable provider available.
- `SEREN_EMBEDDING_MODE=llm-fingerprint`
  Uses the LLM itself to emit a compact JSON concept fingerprint, then hashes that into a retrieval vector. This is a practical fallback when Seren gives you only a chat/completions model.
- `SEREN_EMBEDDING_MODE=auto`
  Prefers the embedding API when configured, otherwise falls back to LLM fingerprint, otherwise to a local lexical hash vector.

Supported model providers:

- `SEREN_MODEL_PROVIDER=openai`
  Uses an OpenAI-compatible chat/completions endpoint for answer synthesis and LLM fingerprint generation.
- `SEREN_MODEL_PROVIDER=anthropic`
  Uses an Anthropic-compatible messages endpoint for answer synthesis and LLM fingerprint generation.
- `SEREN_MODEL_PROVIDER=codex`
  Uses local `codex exec` as the LLM source. In this mode, embedding still prefers a real embedding API if one is configured; otherwise it falls back to LLM fingerprint.

Recommended env wiring:

- If Seren provides `OPENAI_API_KEY` and `OPENAI_EMBEDDING_MODEL`, `auto` will use the embedding API.
- If Seren provides only `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` plus a chat model, `auto` will use LLM fingerprint embeddings.
- If Seren provides `SEREN_MODEL_PROVIDER=codex` and `SEREN_LLM_MODEL`, the runtime will use Codex for LLM tasks and still prefer a real embedding API if one is separately configured.
- If no provider credentials are present, the runtime still works in degraded local mode using lexical hashing and rule-based answer synthesis.

Important tradeoff:

- An embedding model is still better for stable dense retrieval.
- An LLM can substitute for embeddings when needed, but this is an approximation. It is slower, more expensive per query, and less consistent than a dedicated embedding model.

# Development Plan

## Final Architecture

```text
User Query
  -> KAG: query decomposition, domain boundary, domain inclusion/exclusion
  -> Vector TopK: primary semantic recall
  -> Candidate Mapping: chunk -> page / concept / entity / heading
  -> PathRAG: evidence path discovery across candidate nodes
  -> HippoRAG: multi-hop associative expansion
  -> Evidence Graph: structured evidence assembly
  -> Cross-domain Validator: consistency / conflict checks
  -> Constrained Generator: answer with explicit evidence contract
```

## Responsibilities

### 1. KAG

Purpose:

- decompose the user query
- determine main domain, related domains, and excluded domains
- constrain retrieval boundaries
- provide the final reasoning frame

Output contract:

- `main_domains`
- `related_domains`
- `excluded_domains`
- `sub_queries`
- `constraints`
- `allowed_sources`
- `reasoning_frame`

### 2. Vector TopK

Purpose:

- remain the primary candidate recall layer
- recall candidate chunks for each sub-query independently

Rules:

- no direct `Vector TopK -> LLM`
- use multi-route recall per decomposed sub-query
- always pass candidates to path and multi-hop validation layers

### 3. PathRAG

Purpose:

- connect candidate nodes into explainable evidence paths
- validate whether cross-domain claims are actually connected

Typical path:

- `chunk -> concept -> concept -> chunk`
- `chunk -> page -> heading -> concept -> chunk`

### 4. HippoRAG

Purpose:

- expand from candidate nodes through multi-hop association
- find latent but relevant cross-page and cross-document links

Rules:

- Hippo-only evidence cannot produce strong claims without Vector or Path support

### 5. Evidence Graph

Purpose:

- merge vector evidence, path evidence, and multi-hop expansion into one graph
- keep provenance, confidence, relation type, and role labels

Node types:

- `Document`
- `Page`
- `Chunk`
- `Concept`
- `Entity`
- `Evidence`
- `Domain`

Edge types:

- `MENTIONS`
- `IN_DOMAIN`
- `DEPENDS_ON`
- `AFFECTS`
- `CONSTRAINS`
- `IS_EXAMPLE_OF`
- `SUPPORTS`
- `CONFLICTS`
- `COMPLEMENTS`
- `DERIVED_FROM`

### 6. Cross-domain Validator

Purpose:

- detect unsupported cross-domain jumps
- surface conflict and uncertainty explicitly

Hard rules:

- if no vector evidence: reject strong answer
- if cross-domain claim and no path connection: mark uncertain
- if Hippo-only support: do not make strong claim
- if conflicting domains: output trade-off instead of forced single conclusion

### 7. Constrained Generator

Answer sections:

- confirmed conclusions
- evidence chain
- cross-domain explanation
- conflicts / uncertainty
- traceable sources

## Storage Design

### Raw Content

- existing markdown/html/wiki source remains the canonical editable layer

### Vector Store: Qdrant

Collection:

- `wiki_chunks`

Payload fields:

- `chunk_id`
- `doc_id`
- `page_id`
- `title`
- `domain`
- `subdomain`
- `role`
- `entities`
- `keywords`
- `source`
- `section`
- `version`
- `heading_path`
- `updated_at`

### Graph Store: Neo4j

Use Neo4j from the start because this system explicitly requires:

- complex graph traversal
- path analysis
- growing graph write volume

Core labels:

- `:Domain`
- `:Concept`
- `:Entity`
- `:Page`
- `:Chunk`
- `:Evidence`

## Package Plan

### `packages/knowledge-runtime`

- ingest pipeline
- semantic chunker
- metadata enricher
- embedding generator
- concept extractor
- graph writer
- vector writer

### `packages/orchestrator`

- KAG adapter
- query planner
- domain router
- candidate mapper
- PathRAG adapter
- HippoRAG adapter
- evidence graph builder
- validator
- constrained answer assembler

### `packages/storage`

- qdrant client
- neo4j client
- metadata db adapter
- index migration helpers

### `apps/mcp-server`

- MCP protocol only
- input validation
- high-level tool exposure
- response formatting

## Delivery Phases

### Phase 0. Baseline Freeze

- preserve current `seren-wiki`
- create benchmark set from existing `scripts/wiki-benchmark.mjs`
- define evaluation metrics:
  - evidence coverage
  - answer traceability
  - cross-domain correctness
  - uncertainty behavior
  - latency

### Phase 1. Indexing Foundation

- chunk markdown/html into stable units
- add metadata schema
- generate embeddings
- write to Qdrant
- extract concepts and write initial graph into Neo4j

Exit criteria:

- every page has chunk coverage
- every chunk can be mapped back to page and heading
- concept graph exists for at least core wiki pages

### Phase 2. Retrieval V2

- KAG decomposition output consumed by orchestrator
- multi-route Vector TopK by sub-query
- candidate node mapping
- filtered recall by domain and role

Exit criteria:

- no single TopK query monopolizes all domains
- recall results are grouped by main / related / constraint lanes

### Phase 3. Path and Multi-hop Layer

- PathRAG path validation
- HippoRAG association expansion
- merge both into evidence graph

Exit criteria:

- cross-domain claims require explicit path support
- latent relevant nodes can be added as supplementary evidence

### Phase 4. Validation and Generation

- evidence normalization
- confidence scoring
- conflict detection
- constrained answer generator

Exit criteria:

- answers always emit evidence structure
- unsupported claims are blocked or downgraded

### Phase 5. MCP Integration

- add high-level MCP tools
- connect `seren agent` through MCP only
- keep legacy wiki path as fallback

Exit criteria:

- agent integration does not require modifying core retrieval internals in `seren-framework`

## Implementation Order

1. Build chunk + metadata + embedding pipeline
2. Stand up Qdrant and Neo4j adapters
3. Build candidate mapping layer
4. Integrate KAG output schema
5. Integrate PathRAG path validation
6. Integrate HippoRAG expansion
7. Build evidence graph and validator
8. Add MCP facade
9. Run dual-track evaluation against current wiki flow


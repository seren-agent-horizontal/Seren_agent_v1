# Code Reuse And Rewrite Plan

## Goal

Build `seren-wiki-mcp` as a new structured knowledge runtime that strictly follows the target retrieval flow:

1. `Query Decomposer`
2. `Domain Router`
3. `Domain Coupling Graph`
4. `Retrieval Planner`
5. `Hybrid Retriever`
6. `Per-domain Reranker`
7. `Evidence Normalizer`
8. `Evidence Labeler`
9. `Cross-domain Consistency Checker`
10. `Trade-off / Uncertainty Handler`
11. `Evidence Chain Builder`
12. `Constrained Generator`
13. `Agent Final Answer`

The agent integration boundary remains:

`seren-framework -> MCP tools -> seren-wiki-mcp -> Qdrant + Neo4j + wiki/raw`

## Reuse Strategy

### 1. KAG

Use KAG as the reference for:

- query decomposition
- domain boundary control
- retrieval planning
- index-type abstraction
- high-level MCP tool exposure

#### Reuse candidates

- `KAG-master/kag/solver/main_solver.py`
  Use as reference for pipeline assembly, placeholder replacement, and retriever orchestration.
- `KAG-master/kag/indexer/kag_index_manager.py`
  Use as reference for index-type abstraction and retrieval configuration per index.
- `KAG-master/kag/common/graphstore/neo4j_graph_store.py`
  Use as reference for Neo4j schema bootstrapping, constraints, vector/text index initialization, and graph update patterns.
- `KAG-master/kag/builder/component/splitter/semantic_splitter.py`
  Use as reference for LLM-guided semantic segmentation.
- `KAG-master/kag/mcp/server/kag_mcp_server.py`
  Use as reference for high-level MCP tool design only.

#### Rewrite rules

- Do not embed KAG's full pipeline engine wholesale.
- Extract the planning ideas and index contracts into lightweight adapters.
- Replace KAG's OpenSPG-coupled retrievers with `Qdrant` and `Neo4j` backed retrieval components.

### 2. PathRAG

Use PathRAG as the reference for:

- chunk -> entity/relation -> graph construction
- path-based evidence retrieval
- graph-grounded context assembly

#### Reuse candidates

- `PathRAG-main/PathRAG/PathRAG.py`
  Use as reference for the top-level graph-RAG runtime shape and pluggable storage abstraction.
- `PathRAG-main/PathRAG/operate.py`
  Use as reference for chunking, entity extraction, relation extraction, and graph merge/upsert flow.
- `PathRAG-main/api/features/rag_manager.py`
  Use as reference for a service-owned singleton runtime lifecycle.

#### Rewrite rules

- Do not keep `NanoVectorDBStorage` as the main vector layer.
- Do not keep `NetworkXStorage` as the production graph layer.
- Replace storage implementation with `Qdrant + Neo4j`.
- Keep PathRAG's path-centric retrieval logic, but feed it with candidate nodes from Vector TopK.

### 3. HippoRAG

Use HippoRAG as the reference for:

- multi-hop associative expansion
- fact/entity/chunk embedding separation
- graph propagation via Personalized PageRank
- fact reranking before graph walk

#### Reuse candidates

- `HippoRAG-main/src/hipporag/HippoRAG.py`
  Use as reference for retrieval flow: dense retrieval -> fact scoring -> rerank -> graph propagation -> final ranking.
- `HippoRAG-main/src/hipporag/embedding_store.py`
  Use as reference for separate embedding stores for chunk/entity/fact.
- `HippoRAG-main/src/hipporag/rerank.py`
  Use as reference for fact filtering and rerank stage.

#### Rewrite rules

- Do not keep local parquet embedding stores as the primary storage model.
- Do not keep `igraph` as the main graph backend.
- Re-implement graph expansion against `Neo4j`.
- Use HippoRAG as the multi-hop expansion layer after candidate node mapping, not as the full outer runtime.

## Final Mapping

### Ingest / Knowledge Build

- From KAG:
  - semantic splitter
  - chunk / knowledge unit / outline style extraction ideas
- From PathRAG:
  - entity/relation extraction flow
  - graph merge logic
- From HippoRAG:
  - chunk/entity/fact separation
  - OpenIE oriented concept/fact organization

### Retrieval / Planning

- From KAG:
  - query decomposition
  - domain control
  - pipeline planning
- From PathRAG:
  - path-based retrieval between candidate nodes
- From HippoRAG:
  - multi-hop propagation and rerank

### Storage

- KAG contributes useful Neo4j schema and indexing ideas.
- PathRAG and HippoRAG default local stores are references only.
- Production decision remains:
  - `Qdrant` for chunk retrieval
  - `Neo4j` for concept/domain/evidence graph
  - filesystem for source-of-truth wiki/raw

### MCP Layer

- Use KAG's MCP exposure pattern as reference.
- Keep only high-level tools.
- Do not expose low-level planner or graph-expansion primitives as model-controlled tools.

## Non-negotiable Architecture Constraints

- `Qdrant` remains the primary `Vector TopK` entry.
- `Neo4j` remains the primary graph and path engine.
- Graph expansion runs both:
  - before retrieval
  - after retrieval
- Evidence chain building is mandatory before generation.
- Cross-domain claims must be validated by graph/path support.


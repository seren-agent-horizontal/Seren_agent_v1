# Architecture To Code Map

## Query-Time Retrieval Flow

### 1. User Query / Agent Boundary

- Agent-facing entry:
  - `apps/mcp-server/src/server.ts`
  - `packages/service/src/wiki-service.ts`

### 2. Query Decomposer

- `packages/orchestrator/src/pipeline.ts`
  - `QueryDecomposer`

### 3. Domain Router

- `packages/orchestrator/src/pipeline.ts`
  - `DomainRouter`

### 4. Domain Coupling Graph

- `packages/orchestrator/src/pipeline.ts`
  - `DomainCouplingGraph`
- graph backend:
  - `packages/storage/src/impl/neo4j.ts`

### 5. Retrieval Planner

- `packages/orchestrator/src/pipeline.ts`
  - `RetrievalPlanner`

### 6. Hybrid Retriever

- `packages/orchestrator/src/pipeline.ts`
  - `HybridRetriever`
- vector backend:
  - `packages/storage/src/impl/qdrant.ts`

### 7. Per-domain Reranker

- `packages/orchestrator/src/pipeline.ts`
  - `PerDomainReranker`

### 8. Candidate Mapping / PathRAG / HippoRAG

- candidate mapping:
  - `packages/storage/src/impl/neo4j.ts`
    - `mapChunkToGraph`
- PathRAG adapter:
  - `packages/orchestrator/src/pipeline.ts`
    - `PathRagAdapter`
- HippoRAG adapter:
  - `packages/orchestrator/src/pipeline.ts`
    - `HippoRagAdapter`

### 9. Evidence Normalize / Label / Validate / Chain Build / Generate

- `packages/orchestrator/src/pipeline.ts`
  - `EvidenceNormalizer`
  - `EvidenceLabeler`
  - `CrossDomainConsistencyChecker`
  - `TradeoffUncertaintyHandler`
  - `EvidenceChainBuilder`
  - `ConstrainedGenerator`

## Ingest-Time Knowledge Build Flow

### 1. Wiki Source Reader

- `packages/knowledge-runtime/src/wiki-reader.ts`

### 2. Semantic Chunk + Metadata + Concepts

- `packages/knowledge-runtime/src/ingest.ts`
  - `SemanticChunker`
  - `MetadataEnricher`
  - `ConceptRelationExtractor`
  - `WikiIngestPipeline`

### 3. Vector Write

- `packages/knowledge-runtime/src/steps/qdrant-writer.ts`

### 4. Graph Write

- `packages/knowledge-runtime/src/steps/neo4j-writer.ts`

### 5. Reindex Use Case

- `packages/knowledge-runtime/src/reindex.ts`

## Configuration And Shared Contracts

- shared config:
  - `packages/shared/src/config.ts`
- shared domain types:
  - `packages/shared/src/types.ts`
- storage contracts:
  - `packages/storage/src/contracts.ts`

import type {
  CandidateNodeMapping,
  ChunkRecord,
  CoupledConcept,
  EvidencePath,
  RetrievalTask
} from "../../shared/src/types.js";

export interface ChunkVectorStore {
  queryTopK(task: RetrievalTask, topK: number): Promise<ChunkRecord[]>;
  upsertChunks(chunks: ChunkRecord[]): Promise<void>;
}

export interface GraphTraversalStore {
  expandFromConcepts(concepts: string[], depth: number): Promise<CoupledConcept[]>;
  mapChunkToGraph(chunk: ChunkRecord): Promise<CandidateNodeMapping>;
  findEvidencePaths(mappings: CandidateNodeMapping[]): Promise<EvidencePath[]>;
  saveEvidenceSubgraph(
    queryId: string,
    mappings: CandidateNodeMapping[],
    paths: EvidencePath[]
  ): Promise<void>;
}

export interface PageStore {
  getPage(pageId: string): Promise<{ pageId: string; content: string } | null>;
  listPages?(): Promise<Array<{ pageId: string; content: string }>>;
  saveSynthesis(input: {
    title: string;
    content: string;
    tags?: string[];
    relatedPages?: string[];
  }): Promise<{ wikiPath: string; repoPath: string }>;
}

export class InMemoryChunkVectorStore implements ChunkVectorStore {
  private readonly chunks: ChunkRecord[] = [];

  async queryTopK(task: RetrievalTask, topK: number): Promise<ChunkRecord[]> {
    const terms = task.query.toLowerCase().split(/\s+/).filter(Boolean);
    return this.chunks
      .filter(chunk => !task.domains.length || task.domains.includes(chunk.domain))
      .map(chunk => {
        const lowered = chunk.text.toLowerCase();
        const score = terms.reduce(
          (acc, term) => acc + (lowered.includes(term) ? 1 : 0),
          0,
        );
        return { ...chunk, score };
      })
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, topK);
  }

  async upsertChunks(chunks: ChunkRecord[]): Promise<void> {
    this.chunks.push(...chunks);
  }
}

export class InMemoryGraphTraversalStore implements GraphTraversalStore {
  async expandFromConcepts(
    concepts: string[],
    _depth: number,
  ): Promise<CoupledConcept[]> {
    return concepts.map(concept => ({
      sourceConcept: concept,
      targetConcept: `${concept}:related`,
      relation: "affects",
      score: 0.5,
    }));
  }

  async mapChunkToGraph(chunk: ChunkRecord): Promise<CandidateNodeMapping> {
    return {
      chunk,
      pageIds: [chunk.pageId],
      conceptIds: chunk.keywords.slice(0, 2),
      entityIds: chunk.entities,
    };
  }

  async findEvidencePaths(
    mappings: CandidateNodeMapping[],
  ): Promise<EvidencePath[]> {
    return mappings
      .filter(mapping => mapping.conceptIds.length >= 1)
      .map((mapping, index) => ({
        pathId: `path-${index + 1}`,
        nodeIds: [mapping.chunk.chunkId, ...mapping.conceptIds],
        relationTypes: ["MENTIONS", "DEPENDS_ON"],
        explanation: `Path from ${mapping.chunk.chunkId} through related concepts`,
        confidence: 0.55,
      }));
  }

  async saveEvidenceSubgraph(
    _queryId: string,
    _mappings: CandidateNodeMapping[],
    _paths: EvidencePath[],
  ): Promise<void> {}
}

export class InMemoryPageStore implements PageStore {
  private readonly pages = new Map<string, { pageId: string; content: string }>();

  async getPage(
    pageId: string,
  ): Promise<{ pageId: string; content: string } | null> {
    return this.pages.get(pageId) ?? null;
  }

  async listPages(): Promise<Array<{ pageId: string; content: string }>> {
    return [...this.pages.values()];
  }

  async saveSynthesis(input: {
    title: string;
    content: string;
    tags?: string[];
    relatedPages?: string[];
  }): Promise<{ wikiPath: string; repoPath: string }> {
    const slug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const wikiPath = `engineering-assets/syntheses/${slug}.md`;
    this.pages.set(wikiPath, {
      pageId: wikiPath,
      content: input.content,
    });
    return { wikiPath, repoPath: `wiki/${wikiPath}` };
  }
}

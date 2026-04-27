import type { ChunkRecord, RetrievalTask } from "../../../shared/src/types.js";
import type { EmbeddingProvider } from "../../../model-runtime/src/index.js";
import type { ChunkVectorStore } from "../contracts.js";

function qdrantFilter(task: RetrievalTask): Record<string, unknown> | undefined {
  const must: Array<Record<string, unknown>> = [];

  if (task.domains.length > 0) {
    must.push({
      key: "domain",
      match: { any: task.domains },
    });
  }

  const source = task.filters.source;
  if (Array.isArray(source) && source.length > 0) {
    must.push({
      key: "source",
      match: { any: source },
    });
  }

  const role = task.filters.role;
  if (Array.isArray(role) && role.length > 0) {
    must.push({
      key: "role",
      match: { any: role },
    });
  }

  return must.length > 0 ? { must } : undefined;
}

export class QdrantChunkStore implements ChunkVectorStore {
  private readonly localChunks: ChunkRecord[] = [];

  constructor(
    private readonly config: {
      url: string;
      collection: string;
      apiKey?: string;
      vectorSize: number;
    },
    private readonly embeddingProvider: EmbeddingProvider,
  ) {}

  async ensureCollection(): Promise<void> {
    const headers = this.headers();
    const response = await fetch(
      `${this.config.url}/collections/${this.config.collection}`,
      { headers },
    );
    if (response.ok) {
      return;
    }
    await fetch(`${this.config.url}/collections/${this.config.collection}`, {
      method: "PUT",
      headers: {
        ...headers,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        vectors: {
          size: this.config.vectorSize,
          distance: "Cosine",
        },
      }),
    });
  }

  async queryTopK(task: RetrievalTask, topK: number): Promise<ChunkRecord[]> {
    try {
      const queryVector = await this.embeddingProvider.embed(task.query);
      const response = await fetch(
        `${this.config.url}/collections/${this.config.collection}/points/search`,
        {
          method: "POST",
          headers: {
            ...this.headers(),
            "content-type": "application/json",
          },
          body: JSON.stringify({
            vector: queryVector,
            limit: topK * 4,
            filter: qdrantFilter(task),
            with_payload: true,
            with_vector: false,
          }),
        },
      );

      if (response.ok) {
        const json = (await response.json()) as {
          result?: Array<{ payload?: Record<string, unknown>; score?: number }>;
        };
        const points = json.result ?? [];
        return this.rankChunks(
          points
            .map(point => this.payloadToChunk(point.payload ?? {}, point.score))
            .filter((chunk): chunk is ChunkRecord => chunk !== null),
          task,
          topK,
        );
      }
    } catch {}

    return this.rankChunks(this.localChunks, task, topK);
  }

  async upsertChunks(chunks: ChunkRecord[]): Promise<void> {
    for (const chunk of chunks) {
      const existingIndex = this.localChunks.findIndex(item => item.chunkId === chunk.chunkId);
      if (existingIndex >= 0) {
        this.localChunks.splice(existingIndex, 1, chunk);
      } else {
        this.localChunks.push(chunk);
      }
    }
    try {
      await this.ensureCollection();
      await fetch(`${this.config.url}/collections/${this.config.collection}/points`, {
        method: "PUT",
        headers: {
          ...this.headers(),
          "content-type": "application/json",
        },
        body: JSON.stringify({
          points: await Promise.all(
            chunks.map(async chunk => ({
              id: chunk.chunkId,
              vector: await this.embeddingProvider.embed(chunk.text),
              payload: {
                chunkId: chunk.chunkId,
                docId: chunk.docId,
                pageId: chunk.pageId,
                text: chunk.text,
                title: chunk.title,
                domain: chunk.domain,
                subdomain: chunk.subdomain,
                role: chunk.role,
                entities: chunk.entities,
                keywords: chunk.keywords,
                source: chunk.source,
                section: chunk.section,
                version: chunk.version,
                headingPath: chunk.headingPath,
              },
            })),
          ),
        }),
      });
    } catch {}
  }

  private headers(): Record<string, string> {
    return this.config.apiKey ? { "api-key": this.config.apiKey } : {};
  }

  private payloadToChunk(
    payload: Record<string, unknown>,
    score?: number,
  ): ChunkRecord | null {
    if (typeof payload.chunkId !== "string" || typeof payload.text !== "string") {
      return null;
    }
    return {
      chunkId: payload.chunkId,
      docId: String(payload.docId ?? ""),
      pageId: String(payload.pageId ?? ""),
      text: payload.text,
      title: String(payload.title ?? ""),
      domain: String(payload.domain ?? ""),
      subdomain: typeof payload.subdomain === "string" ? payload.subdomain : undefined,
      role: typeof payload.role === "string" ? payload.role as ChunkRecord["role"] : undefined,
      entities: Array.isArray(payload.entities) ? payload.entities.map(String) : [],
      keywords: Array.isArray(payload.keywords) ? payload.keywords.map(String) : [],
      source: String(payload.source ?? ""),
      section: String(payload.section ?? ""),
      version: String(payload.version ?? ""),
      headingPath: Array.isArray(payload.headingPath) ? payload.headingPath.map(String) : [],
      score,
    };
  }

  private rankChunks(
    chunks: ChunkRecord[],
    task: RetrievalTask,
  topK: number,
  ): ChunkRecord[] {
    const queryTokens = tokenize(task.query);
    const seen = new Map<string, ChunkRecord>();

    for (const chunk of chunks) {
      if (task.domains.length > 0 && !task.domains.includes(chunk.domain)) {
        continue;
      }
      if (!matchesFilters(chunk, task)) {
        continue;
      }

      const score = scoreChunk(chunk, queryTokens);
      if (score <= 0) {
        continue;
      }

      const existing = seen.get(chunk.chunkId);
      if (!existing || (existing.score ?? 0) < score) {
        seen.set(chunk.chunkId, { ...chunk, score });
      }
    }

    return [...seen.values()]
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, topK);
  }
}

function matchesFilters(chunk: ChunkRecord, task: RetrievalTask): boolean {
  const source = task.filters.source;
  if (Array.isArray(source) && source.length > 0 && !source.includes(chunk.source)) {
    return false;
  }

  const role = task.filters.role;
  if (Array.isArray(role) && role.length > 0 && (!chunk.role || !role.includes(chunk.role))) {
    return false;
  }

  return true;
}

function scoreChunk(chunk: ChunkRecord, queryTokens: string[]): number {
  if (queryTokens.length === 0) {
    return 0;
  }

  const textTokens = new Set(tokenize(chunk.text));
  const titleTokens = new Set(tokenize(chunk.title));
  const sectionTokens = new Set(tokenize(chunk.section));
  const keywordTokens = new Set(chunk.keywords.flatMap(tokenize));
  const domainTokens = new Set(tokenize(chunk.domain));

  let textHits = 0;
  let titleHits = 0;
  let sectionHits = 0;
  let keywordHits = 0;
  let domainHits = 0;
  let uniqueHits = 0;

  for (const token of queryTokens) {
    const matched =
      textTokens.has(token) ||
      titleTokens.has(token) ||
      sectionTokens.has(token) ||
      keywordTokens.has(token) ||
      domainTokens.has(token);

    if (matched) {
      uniqueHits += 1;
    }
    if (textTokens.has(token)) textHits += 1;
    if (titleTokens.has(token)) titleHits += 1;
    if (sectionTokens.has(token)) sectionHits += 1;
    if (keywordTokens.has(token)) keywordHits += 1;
    if (domainTokens.has(token)) domainHits += 1;
  }

  const coverage = uniqueHits / queryTokens.length;
  const phraseBoost = chunk.text.toLowerCase().includes(queryTokens.join(" ")) ? 3 : 0;
  const vectorBoost = (chunk.score ?? 0) * 4;
  const score =
    vectorBoost +
    phraseBoost +
    (coverage * 5) +
    textHits +
    (titleHits * 2) +
    (sectionHits * 1.5) +
    (keywordHits * 1.75) +
    (domainHits * 2.5);

  const minHits = queryTokens.length >= 4 ? 3 : 2;
  const minCoverage = queryTokens.length >= 4 ? 0.45 : 0.34;
  if (uniqueHits < minHits && coverage < minCoverage) {
    return 0;
  }

  const pagePenalty = /(^|\/)README\.md$/i.test(chunk.pageId) ? 0.65 : 1;
  return Number((score * pagePenalty).toFixed(3));
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(token => token.length > 2 && !STOPWORDS.has(token));
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "what",
  "when",
  "where",
  "which",
  "who",
  "whom",
  "whose",
  "why",
  "how",
  "into",
  "onto",
  "about",
  "between",
  "through",
  "does",
  "have",
  "has",
  "had",
  "will",
  "would",
  "could",
  "should",
  "your",
  "their",
  "them",
  "they",
]);

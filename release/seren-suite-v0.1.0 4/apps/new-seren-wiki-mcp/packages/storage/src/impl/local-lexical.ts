import type { ChunkRecord, RetrievalTask } from "../../../shared/src/types.js";
import type { ChunkVectorStore } from "../contracts.js";

export class LocalLexicalChunkStore implements ChunkVectorStore {
  private readonly chunks = new Map<string, ChunkRecord>();

  async queryTopK(task: RetrievalTask, topK: number): Promise<ChunkRecord[]> {
    const queryTokens = tokenize(task.query);
    const ranked: ChunkRecord[] = [];

    for (const chunk of this.chunks.values()) {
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
      ranked.push({ ...chunk, score });
    }

    return ranked
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, topK);
  }

  async upsertChunks(chunks: ChunkRecord[]): Promise<void> {
    for (const chunk of chunks) {
      this.chunks.set(chunk.chunkId, chunk);
    }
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
  const score =
    phraseBoost +
    (coverage * 5) +
    textHits +
    (titleHits * 2) +
    (sectionHits * 1.5) +
    (keywordHits * 1.75) +
    (domainHits * 2.5);

  const minHits = queryTokens.length >= 4 ? 3 : 1;
  const minCoverage = queryTokens.length >= 4 ? 0.45 : 0.2;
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
]);

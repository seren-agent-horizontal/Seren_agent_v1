import type { IngestedKnowledge } from "../ingest.js";
import type { ChunkVectorStore } from "../../../storage/src/contracts.js";

export class QdrantWriter {
  constructor(private readonly vectorStore: ChunkVectorStore) {}

  async write(knowledge: IngestedKnowledge): Promise<void> {
    await this.vectorStore.upsertChunks(knowledge.chunks);
  }
}

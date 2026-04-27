import type { ChunkRecord } from "../../../shared/src/types.js";
import type { IngestedKnowledge } from "../ingest.js";
import type { Neo4jGraphTraversalStore } from "../../../storage/src/impl/neo4j.js";

export class Neo4jWriter {
  constructor(private readonly graphStore: Neo4jGraphTraversalStore) {}

  async write(knowledge: IngestedKnowledge): Promise<void> {
    await this.graphStore.initializeSchema();
    for (const chunk of knowledge.chunks) {
      await this.graphStore.upsertIngestedChunk(chunk);
      await this.upsertEntities(chunk);
    }
    for (const concept of knowledge.concepts) {
      const owningChunk = knowledge.chunks.find(chunk =>
        concept.conceptId.startsWith(`concept-${chunk.chunkId}`),
      );
      if (!owningChunk) {
        continue;
      }
      await this.graphStore.upsertConcept(owningChunk, { name: concept.name });
      for (const relation of concept.relations) {
        const targetConcept = knowledge.concepts.find(
          candidate => candidate.conceptId === relation.targetConceptId,
        );
        if (!targetConcept) {
          continue;
        }
        await this.graphStore.upsertConcept(owningChunk, {
          name: concept.name,
          relation: {
            target: targetConcept.name,
            type: relation.relation.toUpperCase(),
          },
        });
      }
    }
  }

  private async upsertEntities(chunk: ChunkRecord): Promise<void> {
    for (const entity of chunk.entities) {
      await this.graphStore.upsertEntityMention(chunk, entity);
    }
  }
}

import { WikiIngestPipeline } from "./ingest.js";
import { WikiSourceReader } from "./wiki-reader.js";
import { QdrantWriter } from "./steps/qdrant-writer.js";
import { Neo4jWriter } from "./steps/neo4j-writer.js";

export class ReindexWikiUseCase {
  constructor(
    private readonly reader: WikiSourceReader,
    private readonly ingest: WikiIngestPipeline,
    private readonly qdrantWriter: QdrantWriter,
    private readonly neo4jWriter: Neo4jWriter,
  ) {}

  async run(): Promise<{ indexedDocuments: number; indexedChunks: number }> {
    const docs = await this.reader.listDocuments();
    let indexedChunks = 0;
    for (const doc of docs) {
      const knowledge = this.ingest.run(doc);
      indexedChunks += knowledge.chunks.length;
      await this.qdrantWriter.write(knowledge);
      await this.neo4jWriter.write(knowledge);
    }
    return {
      indexedDocuments: docs.length,
      indexedChunks,
    };
  }
}

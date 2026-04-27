import type {
  CandidateNodeMapping,
  ChunkRecord,
  CoupledConcept,
  EvidencePath,
} from "../../../shared/src/types.js";
import type { GraphTraversalStore } from "../contracts.js";

export class Neo4jGraphTraversalStore implements GraphTraversalStore {
  private readonly conceptGraph = new Map<string, Set<string>>();
  private readonly chunkMappings = new Map<string, ChunkRecord>();

  constructor(
    private readonly config: {
      url: string;
      database: string;
      username?: string;
      password?: string;
    },
  ) {}

  async initializeSchema(): Promise<void> {
    try {
      await this.cypher(`
      CREATE CONSTRAINT document_id IF NOT EXISTS FOR (n:Document) REQUIRE n.id IS UNIQUE;
      CREATE CONSTRAINT page_id IF NOT EXISTS FOR (n:Page) REQUIRE n.id IS UNIQUE;
      CREATE CONSTRAINT chunk_id IF NOT EXISTS FOR (n:Chunk) REQUIRE n.id IS UNIQUE;
      CREATE CONSTRAINT concept_id IF NOT EXISTS FOR (n:Concept) REQUIRE n.id IS UNIQUE;
      CREATE CONSTRAINT domain_id IF NOT EXISTS FOR (n:Domain) REQUIRE n.id IS UNIQUE;
      CREATE CONSTRAINT entity_id IF NOT EXISTS FOR (n:Entity) REQUIRE n.id IS UNIQUE;
      CREATE CONSTRAINT evidence_id IF NOT EXISTS FOR (n:Evidence) REQUIRE n.id IS UNIQUE;
      `);
    } catch {}
  }

  async expandFromConcepts(concepts: string[], depth: number): Promise<CoupledConcept[]> {
    if (concepts.length === 0) {
      return [];
    }
    const records = await this.cypher(
      `
      UNWIND $concepts AS conceptName
      MATCH (c:Concept {name: conceptName})-[r:DEPENDS_ON|AFFECTS|CONSTRAINS|IS_EXAMPLE_OF*1..${Math.max(1, depth)}]->(t:Concept)
      RETURN c.name AS sourceConcept, t.name AS targetConcept, type(last(r)) AS relation, 0.7 AS score
      LIMIT 50
      `,
      { concepts },
    );
    if (records.length > 0) {
      return records.map(record => ({
        sourceConcept: String(record.sourceConcept),
        targetConcept: String(record.targetConcept),
        relation: String(record.relation).toLowerCase() as CoupledConcept["relation"],
        score: Number(record.score ?? 0.7),
      }));
    }

    const expanded: CoupledConcept[] = [];
    for (const concept of concepts) {
      for (const target of this.conceptGraph.get(concept) ?? []) {
        expanded.push({
          sourceConcept: concept,
          targetConcept: target,
          relation: "depends_on",
          score: 0.5,
        });
      }
    }
    return expanded;
  }

  async mapChunkToGraph(chunk: ChunkRecord): Promise<CandidateNodeMapping> {
    return {
      chunk,
      pageIds: [chunk.pageId],
      conceptIds: chunk.keywords,
      entityIds: chunk.entities,
    };
  }

  async findEvidencePaths(mappings: CandidateNodeMapping[]): Promise<EvidencePath[]> {
    const concepts = Array.from(new Set(mappings.flatMap(mapping => mapping.conceptIds)));
    if (concepts.length < 2) {
      return [];
    }
    const records = await this.cypher(
      `
      UNWIND $concepts AS sourceName
      UNWIND $concepts AS targetName
      WITH sourceName, targetName WHERE sourceName <> targetName
      MATCH p = shortestPath((a:Concept {name: sourceName})-[*..4]-(b:Concept {name: targetName}))
      RETURN sourceName, targetName, [n IN nodes(p) | coalesce(n.name, n.id)] AS nodeIds,
             [rel IN relationships(p) | type(rel)] AS relationTypes
      LIMIT 20
      `,
      { concepts },
    );
    if (records.length > 0) {
      return records.map((record, index) => ({
        pathId: `neo4j-path-${index + 1}`,
        nodeIds: Array.isArray(record.nodeIds) ? record.nodeIds.map(String) : [],
        relationTypes: Array.isArray(record.relationTypes)
          ? record.relationTypes.map(String)
          : [],
        explanation: `Path from ${String(record.sourceName)} to ${String(record.targetName)}`,
        confidence: 0.7,
      }));
    }

    return mappings
      .filter(mapping => mapping.conceptIds.length >= 2)
      .map((mapping, index) => ({
        pathId: `local-path-${index + 1}`,
        nodeIds: [mapping.chunk.chunkId, ...mapping.conceptIds],
        relationTypes: ["MENTIONS", "DEPENDS_ON"],
        explanation: `Local fallback path through ${mapping.conceptIds.join(" -> ")}`,
        confidence: 0.55,
      }));
  }

  async saveEvidenceSubgraph(
    queryId: string,
    mappings: CandidateNodeMapping[],
    paths: EvidencePath[],
  ): Promise<void> {
    await this.cypher(
      `
      MERGE (q:Evidence {id: $queryId})
      SET q.type = 'query_evidence_root'
      `,
      { queryId },
    );

    for (const mapping of mappings) {
      await this.cypher(
        `
        MERGE (c:Chunk {id: $chunkId})
        SET c.pageId = $pageId, c.domain = $domain, c.text = $text
        MERGE (q:Evidence {id: $queryId})
        MERGE (e:Evidence {id: $evidenceId})
        SET e.chunkId = $chunkId, e.domain = $domain
        MERGE (q)-[:SUPPORTS]->(e)
        MERGE (e)-[:DERIVED_FROM]->(c)
        `,
        {
          queryId,
          evidenceId: `evidence:${queryId}:${mapping.chunk.chunkId}`,
          chunkId: mapping.chunk.chunkId,
          pageId: mapping.chunk.pageId,
          domain: mapping.chunk.domain,
          text: mapping.chunk.text,
        },
      );
    }

    for (const path of paths) {
      await this.cypher(
        `
        MERGE (p:Evidence {id: $pathId})
        SET p.type = 'evidence_path', p.explanation = $explanation, p.confidence = $confidence
        MERGE (q:Evidence {id: $queryId})
        MERGE (q)-[:COMPLEMENTS]->(p)
        `,
        {
          queryId,
          pathId: path.pathId,
          explanation: path.explanation,
          confidence: path.confidence,
        },
      );
    }
  }

  async upsertIngestedChunk(chunk: ChunkRecord): Promise<void> {
    this.chunkMappings.set(chunk.chunkId, chunk);
    try {
      await this.cypher(
      `
      MERGE (d:Document {id: $docId})
      MERGE (p:Page {id: $pageId})
      SET p.title = $title
      MERGE (c:Chunk {id: $chunkId})
      SET c.text = $text, c.section = $section, c.version = $version, c.domain = $domain
      MERGE (d)-[:HAS_PAGE]->(p)
      MERGE (p)-[:HAS_CHUNK]->(c)
      `,
        {
          docId: chunk.docId,
          pageId: chunk.pageId,
          title: chunk.title,
          chunkId: chunk.chunkId,
          text: chunk.text,
          section: chunk.section,
          version: chunk.version,
          domain: chunk.domain,
        },
      );
    } catch {}
  }

  async upsertConcept(
    chunk: ChunkRecord,
    concept: { name: string; relation?: { target: string; type: string } },
  ): Promise<void> {
    if (!this.conceptGraph.has(concept.name)) {
      this.conceptGraph.set(concept.name, new Set());
    }
    if (concept.relation) {
      this.conceptGraph.get(concept.name)?.add(concept.relation.target);
    }

    try {
      await this.cypher(
      `
      MERGE (chunk:Chunk {id: $chunkId})
      MERGE (concept:Concept {id: $conceptId})
      SET concept.name = $conceptName
      MERGE (chunk)-[:MENTIONS]->(concept)
      MERGE (domain:Domain {id: $domainId})
      SET domain.name = $domainName
      MERGE (concept)-[:IN_DOMAIN]->(domain)
      `,
      {
        chunkId: chunk.chunkId,
        conceptId: `${chunk.chunkId}:${concept.name}`,
        conceptName: concept.name,
        domainId: chunk.domain,
        domainName: chunk.domain,
        },
      );

      if (concept.relation) {
        await this.cypher(
        `
        MATCH (src:Concept {id: $sourceId})
        MERGE (tgt:Concept {id: $targetId})
        SET tgt.name = $targetName
        MERGE (src)-[r:${concept.relation.type}]->(tgt)
        `,
        {
          sourceId: `${chunk.chunkId}:${concept.name}`,
          targetId: `${chunk.chunkId}:${concept.relation.target}`,
          targetName: concept.relation.target,
          },
        );
      }
    } catch {}
  }

  async upsertEntityMention(chunk: ChunkRecord, entity: string): Promise<void> {
    try {
      await this.cypher(
      `
      MERGE (c:Chunk {id: $chunkId})
      MERGE (e:Entity {id: $entityId})
      SET e.name = $entityName
      MERGE (c)-[:MENTIONS]->(e)
      `,
      {
        chunkId: chunk.chunkId,
        entityId: `${chunk.chunkId}:${entity}`,
        entityName: entity,
        },
      );
    } catch {}
  }

  private async cypher(
    query: string,
    parameters: Record<string, unknown> = {},
  ): Promise<Array<Record<string, unknown>>> {
    try {
      const response = await fetch(
        `${this.config.url}/db/${this.config.database}/tx/commit`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...this.basicAuthHeader(),
          },
          body: JSON.stringify({
            statements: [
              {
                statement: query,
                parameters,
              },
            ],
          }),
        },
      );

      if (!response.ok) {
        return [];
      }

      const json = (await response.json()) as {
        results?: Array<{
          columns: string[];
          data: Array<{ row: unknown[] }>;
        }>;
      };
      const result = json.results?.[0];
      if (!result) {
        return [];
      }
      return result.data.map(entry =>
        Object.fromEntries(result.columns.map((column, index) => [column, entry.row[index]])),
      );
    } catch {
      return [];
    }
  }

  private basicAuthHeader(): Record<string, string> {
    if (!this.config.username || !this.config.password) {
      return {};
    }
    const encoded = Buffer.from(
      `${this.config.username}:${this.config.password}`,
      "utf8",
    ).toString("base64");
    return { authorization: `Basic ${encoded}` };
  }
}

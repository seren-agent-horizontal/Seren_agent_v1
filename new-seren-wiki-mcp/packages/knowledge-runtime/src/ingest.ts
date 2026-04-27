import type { ChunkRecord, EvidenceRole } from "../../shared/src/types.js";

export interface RawWikiDocument {
  docId: string;
  pageId: string;
  title: string;
  source: string;
  version: string;
  markdown: string;
  docType?: string;
  tags?: string[];
  relatedPages?: string[];
}

export interface SemanticChunk {
  chunkId: string;
  text: string;
  section: string;
  headingPath: string[];
}

export interface MetadataEnrichment {
  domain: string;
  subdomain?: string;
  role?: EvidenceRole;
  entities: string[];
  keywords: string[];
}

export interface IngestedKnowledge {
  chunks: ChunkRecord[];
  concepts: Array<{
    conceptId: string;
    name: string;
    domain: string;
    relations: Array<{
      targetConceptId: string;
      relation:
        | "depends_on"
        | "affects"
        | "constrains"
        | "is_example_of";
    }>;
  }>;
}

export class SemanticChunker {
  chunk(doc: RawWikiDocument): SemanticChunk[] {
    const sections = doc.markdown
      .split(/\n##+\s+/)
      .map(part => part.trim())
      .filter(Boolean);

    if (sections.length === 0) {
      return [
        {
          chunkId: `${doc.docId}:0`,
          text: doc.markdown.trim(),
          section: "body",
          headingPath: ["body"],
        },
      ];
    }

    return sections.map((section, index) => {
      const [heading, ...rest] = section.split("\n");
      return {
        chunkId: `${doc.docId}:${index}`,
        text: rest.join("\n").trim() || heading.trim(),
        section: heading.trim(),
        headingPath: [heading.trim()],
      };
    });
  }
}

export class MetadataEnricher {
  enrich(chunk: SemanticChunk, doc: RawWikiDocument): MetadataEnrichment {
    const derivedTags = (doc.tags ?? []).map(tag => tag.toLowerCase());
    const keywords = Array.from(
      new Set(
        [doc.title, chunk.section, chunk.text, ...derivedTags]
          .join("\n")
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter(token => token.length > 2 && !STOPWORDS.has(token))
          .slice(0, 18),
      ),
    );

    const pageParts = doc.pageId.split("/");
    const folderDomain = pageParts.length > 1
      ? pageParts[0].replace(/\.md$/, "")
      : undefined;
    const domain = this.inferSemanticDomain(doc, chunk.text, folderDomain);

    return {
      domain,
      subdomain: doc.title,
      role: this.detectRole(chunk.section, chunk.text),
      entities: this.extractEntities(chunk.text),
      keywords,
    };
  }

  private detectRole(section: string, text: string): EvidenceRole {
    const lowered = `${section}\n${text}`.toLowerCase();
    if (lowered.includes("question") || lowered.includes("uncertaint")) return "constraint";
    if (lowered.includes("evidence used") || lowered.includes("fact from")) return "definition";
    if (lowered.includes("for example") || lowered.includes("e.g.")) return "example";
    if (lowered.includes("must") || lowered.includes("should not") || lowered.includes("out of scope")) {
      return "constraint";
    }
    if (lowered.includes("is defined as") || lowered.includes("refers to")) return "definition";
    if (lowered.includes("because") || lowered.includes("therefore")) return "principle";
    if (
      lowered.includes("works by") ||
      lowered.includes("process") ||
      lowered.includes("mechanism") ||
      lowered.includes("how it works")
    ) {
      return "mechanism";
    }
    return "conclusion";
  }

  private extractEntities(text: string): string[] {
    return Array.from(
      new Set(
        (text.match(/\b[A-Z][A-Za-z0-9_-]{2,}\b/g) ?? []).slice(0, 8),
      ),
    );
  }

  private inferSemanticDomain(
    doc: RawWikiDocument,
    text: string,
    folderDomain?: string,
  ): string {
    const tags = (doc.tags ?? []).map(tag => tag.toLowerCase());
    const preferredTag = tags.find(tag => !GENERIC_TAGS.has(tag));
    if (preferredTag) {
      return preferredTag;
    }

    const lowered = `${doc.title}\n${text}`.toLowerCase();
    if (lowered.includes("international trade") || lowered.includes("trade ")) {
      return "international-trade";
    }
    if (
      lowered.includes("transformer") ||
      lowered.includes("machine learning") ||
      lowered.includes("neural network") ||
      lowered.includes("attention mechanism") ||
      lowered.includes("language model")
    ) {
      return "machine-learning";
    }
    if (lowered.includes("product") || lowered.includes("workflow") || lowered.includes("mvp")) {
      return "product-strategy";
    }
    if (lowered.includes("concept")) return "concepts";
    if (lowered.includes("entity")) return "entities";
    if (lowered.includes("synthesis")) return "syntheses";
    if (lowered.includes("source")) return "sources";
    return folderDomain ?? "general";
  }
}

export class ConceptRelationExtractor {
  extract(chunks: ChunkRecord[]): IngestedKnowledge["concepts"] {
    return chunks
      .flatMap(chunk => chunk.keywords.map(keyword => ({ chunk, keyword })))
      .map(({ chunk, keyword }, index) => ({
        conceptId: `concept-${chunk.chunkId}-${index}`,
        name: keyword,
        domain: chunk.domain,
        relations: index === 0
          ? []
          : [
              {
                targetConceptId: `concept-${chunk.chunkId}-${index - 1}`,
                relation: "depends_on" as const,
              },
            ],
      }));
  }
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
  "they",
  "them",
  "their",
  "there",
  "then",
  "than",
  "also",
  "have",
  "has",
  "had",
  "will",
  "would",
  "could",
  "should",
]);

const GENERIC_TAGS = new Set([
  "overview",
  "questions",
  "question",
  "faq",
  "workflow",
  "maintenance",
  "active",
  "source",
  "synthesis",
  "concept",
  "entity",
  "index",
  "log",
  "update",
  "query",
  "lint",
]);

export class WikiIngestPipeline {
  constructor(
    private readonly chunker = new SemanticChunker(),
    private readonly enricher = new MetadataEnricher(),
    private readonly conceptExtractor = new ConceptRelationExtractor(),
  ) {}

  run(doc: RawWikiDocument): IngestedKnowledge {
    const chunks = this.chunker.chunk(doc).map(chunk => {
      const meta = this.enricher.enrich(chunk, doc);
      return {
        chunkId: chunk.chunkId,
        docId: doc.docId,
        pageId: doc.pageId,
        text: chunk.text,
        title: doc.title,
        domain: meta.domain,
        subdomain: meta.subdomain,
        role: meta.role,
        entities: meta.entities,
        keywords: meta.keywords,
        source: doc.source,
        section: chunk.section,
        version: doc.version,
        headingPath: chunk.headingPath,
      } satisfies ChunkRecord;
    });

    return {
      chunks,
      concepts: this.conceptExtractor.extract(chunks),
    };
  }
}

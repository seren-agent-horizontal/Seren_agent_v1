import type {
  CandidateNodeMapping,
  ChunkRecord,
  ConsistencyResult,
  CoupledConcept,
  DecomposedQuery,
  EvidenceChain,
  EvidencePath,
  EvidenceRecord,
  PipelineTrace,
  RelationTag,
  RetrievalTask,
  RoutedDomains,
  StructuredAnswer,
  UserQuery,
} from "../../shared/src/types.js";
import type {
  ChunkVectorStore,
  GraphTraversalStore,
  PageStore,
} from "../../storage/src/contracts.js";
import type { AnswerSynthesisProvider } from "../../model-runtime/src/index.js";
import { KagQueryAdapter } from "./adapters/kag-adapter.js";
import { PathRagEvidenceAdapter } from "./adapters/pathrag-adapter.js";
import { HippoRagExpansionAdapter } from "./adapters/hipporag-adapter.js";

export class QueryDecomposer {
  constructor(private readonly kag: KagQueryAdapter) {}

  run(query: UserQuery): DecomposedQuery {
    return this.kag.decompose(query);
  }
}

export class DomainRouter {
  constructor(private readonly kag: KagQueryAdapter) {}

  run(input: DecomposedQuery): RoutedDomains {
    return this.kag.route(input);
  }
}

export class DomainCouplingGraph {
  constructor(
    private readonly graphStore: GraphTraversalStore,
    private readonly depth: number,
  ) {}

  async expand(routed: RoutedDomains, decomposed: DecomposedQuery): Promise<CoupledConcept[]> {
    return this.graphStore.expandFromConcepts(
      [...routed.mainDomains, ...decomposed.conceptVariables],
      this.depth,
    );
  }
}

export class RetrievalPlanner {
  run(
    query: UserQuery,
    decomposed: DecomposedQuery,
    routed: RoutedDomains,
    coupled: CoupledConcept[],
  ): RetrievalTask[] {
    const baseFilters = { source: query.allowedSources };
    const tasks: RetrievalTask[] = [];
    const fastMode = isPretoolFast(query);
    const primarySubQueries = fastMode
      ? decomposed.subQueries.slice(0, 2)
      : decomposed.subQueries;

    for (const [index, subQuery] of primarySubQueries.entries()) {
      tasks.push({
        id: `primary-${index + 1}`,
        lane: "primary",
        query: subQuery,
        domains: routed.mainDomains,
        filters: baseFilters,
      });
    }

    if (!fastMode && (routed.relatedDomains.length > 0 || coupled.length > 0)) {
      tasks.push({
        id: "related-1",
        lane: "related",
        query: query.text,
        domains: routed.relatedDomains,
        filters: {
          ...baseFilters,
          concepts: coupled.map(item => item.targetConcept),
        },
      });
    }

    if (decomposed.constraints.length > 0) {
      tasks.push({
        id: "constraint-1",
        lane: "constraint",
        query: fastMode
          ? decomposed.constraints.slice(0, 2).join("; ")
          : decomposed.constraints.join("; "),
        domains: routed.mainDomains,
        filters: { ...baseFilters, role: ["constraint", "definition"] },
      });
    }

    return tasks;
  }
}

export class HybridRetriever {
  constructor(
    private readonly vectorStore: ChunkVectorStore,
    private readonly topKByLane: Record<RetrievalTask["lane"], number>,
  ) {}

  async run(tasks: RetrievalTask[], fastMode = false): Promise<ChunkRecord[]> {
    const all = await Promise.all(
      tasks.map(task =>
        this.vectorStore.queryTopK(
          task,
          fastMode
            ? Math.max(2, Math.ceil(this.topKByLane[task.lane] / 2))
            : this.topKByLane[task.lane],
        ),
      ),
    );
    const deduped = new Map<string, ChunkRecord>();
    for (const chunk of all.flat()) {
      const existing = deduped.get(chunk.chunkId);
      if (!existing || (existing.score ?? 0) < (chunk.score ?? 0)) {
        deduped.set(chunk.chunkId, chunk);
      }
    }
    return [...deduped.values()];
  }
}

export class PerDomainReranker {
  run(chunks: ChunkRecord[]): ChunkRecord[] {
    return [...chunks].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  }
}

export class EvidenceNormalizer {
  run(chunks: ChunkRecord[]): EvidenceRecord[] {
    return chunks.map((chunk, index) => ({
      evidenceId: `evidence-${index + 1}`,
      chunkId: chunk.chunkId,
      content: chunk.text,
      domainTag: chunk.domain,
      roleTag: chunk.role ?? "unknown",
      relationTags: [],
      sourceTag: `${chunk.source}:${chunk.section}`,
      confidence: Math.min(0.95, 0.5 + ((chunk.score ?? 0) * 0.1)),
      pageId: chunk.pageId,
      conceptIds: chunk.keywords,
      entityIds: chunk.entities,
    }));
  }
}

export class EvidenceLabeler {
  run(evidence: EvidenceRecord[]): EvidenceRecord[] {
    return evidence.map(item => {
      const lowered = item.content.toLowerCase();
      const relationTags: RelationTag[] = lowered.includes("uncertain") ||
        lowered.includes("not yet") ||
        lowered.includes("outdated") ||
        lowered.includes("contradiction") ||
        lowered.includes("unsupported")
        ? ["conflicts"]
        : item.roleTag === "definition" || item.roleTag === "constraint"
          ? ["supports"]
          : ["complements"];
      return {
        ...item,
        relationTags,
      };
    });
  }
}

export class CrossDomainConsistencyChecker {
  run(evidence: EvidenceRecord[], paths: EvidencePath[]): ConsistencyResult {
    const hasConflict = evidence.some(item => item.relationTags.includes("conflicts"));
    const topEvidence = evidence.slice(0, 3);
    const strongEvidence = topEvidence.filter(item => item.confidence >= 0.72);
    const hasInsufficientEvidence =
      evidence.length === 0 ||
      strongEvidence.length === 0 ||
      (evidence.length >= 2 && paths.length === 0);
    const issues: string[] = [];

    if (hasConflict) issues.push("conflicting evidence detected across domains");
    if (hasInsufficientEvidence) {
      issues.push("knowledge base does not contain enough path-supported evidence for a strong answer");
    }

    return { hasConflict, hasInsufficientEvidence, issues };
  }
}

export class TradeoffUncertaintyHandler {
  run(consistency: ConsistencyResult, evidence: EvidenceRecord[]): string[] {
    const notes = [...consistency.issues];
    if (evidence.every(item => item.confidence < 0.6)) {
      notes.push("all evidence confidence is weak");
    }
    return notes;
  }
}

export class EvidenceChainBuilder {
  run(
    evidence: EvidenceRecord[],
    paths: EvidencePath[],
    uncertainties: string[],
  ): EvidenceChain {
    return {
      summary: "Evidence chain assembled from primary retrieval, path validation, and multi-hop expansion.",
      confirmedConclusions: evidence
        .filter(item => item.relationTags.includes("supports") || item.confidence >= 0.82)
        .slice(0, 3)
        .map(item => summarizeContent(item.content)),
      supportingEvidence: evidence,
      paths,
      uncertainties,
      traceableSources: Array.from(new Set(evidence.map(item => item.sourceTag))),
    };
  }
}

export class ConstrainedGenerator {
  constructor(private readonly answerProvider: AnswerSynthesisProvider | null) {}

  async run(
    query: UserQuery,
    chain: EvidenceChain,
    consistency: ConsistencyResult,
  ): Promise<StructuredAnswer> {
    const fastMode = isPretoolFast(query);
    const caveats = [...chain.uncertainties];
    if (consistency.hasConflict) {
      caveats.push("A single forced conclusion is unsafe because cross-domain evidence conflicts.");
    }

    if (consistency.hasInsufficientEvidence || chain.supportingEvidence.length === 0) {
      return {
        answer: `The wiki does not contain enough evidence to answer "${query.text}" reliably.`,
        confirmedConclusions: [],
        evidenceChain: chain,
        relatedKnowledgeExplanation: chain.paths.map(path => path.explanation),
        conflictsOrUncertainties: caveats,
        traceableSources: chain.traceableSources,
      };
    }

    const supportingClaims = chain.confirmedConclusions.slice(0, 2);
    let answer = supportingClaims.length > 0
      ? supportingClaims.join(" ")
      : `Evidence was found for "${query.text}", but no stable synthesis could be produced.`;
    if (this.answerProvider && !fastMode) {
      try {
        answer = await this.answerProvider.synthesize({
          query,
          evidenceChain: chain,
          consistency,
        });
      } catch {}
    }

    return {
      answer,
      confirmedConclusions: chain.confirmedConclusions,
      evidenceChain: chain,
      relatedKnowledgeExplanation: chain.paths.map(path => path.explanation),
      conflictsOrUncertainties: caveats,
      traceableSources: chain.traceableSources,
    };
  }
}

export class PathRagAdapter {
  constructor(private readonly pathrag: PathRagEvidenceAdapter) {}

  async run(mappings: CandidateNodeMapping[]): Promise<EvidencePath[]> {
    return this.pathrag.validateCandidatePaths(mappings);
  }
}

export class HippoRagAdapter {
  constructor(private readonly hipporag: HippoRagExpansionAdapter) {}

  async expand(mappings: CandidateNodeMapping[]): Promise<CandidateNodeMapping[]> {
    return this.hipporag.expand(mappings);
  }
}

export class StructuredWikiPipeline {
  private readonly kag = new KagQueryAdapter();
  private readonly decomposer = new QueryDecomposer(this.kag);
  private readonly router = new DomainRouter(this.kag);
  private readonly planner = new RetrievalPlanner();
  private readonly reranker = new PerDomainReranker();
  private readonly normalizer = new EvidenceNormalizer();
  private readonly labeler = new EvidenceLabeler();
  private readonly checker = new CrossDomainConsistencyChecker();
  private readonly uncertainty = new TradeoffUncertaintyHandler();
  private readonly chainBuilder = new EvidenceChainBuilder();
  private readonly generator: ConstrainedGenerator;
  private readonly couplingGraph: DomainCouplingGraph;
  private readonly retriever: HybridRetriever;
  private readonly pathRag: PathRagAdapter;
  private readonly hippoRag: HippoRagAdapter;

  constructor(
    private readonly deps: {
      vectorStore: ChunkVectorStore;
      graphStore: GraphTraversalStore;
      pageStore: PageStore;
      retrievalConfig?: {
        primaryTopK: number;
        relatedTopK: number;
        constraintTopK: number;
        pathDepth: number;
        hippoExpansionLimit: number;
      };
      answerProvider?: AnswerSynthesisProvider | null;
    },
  ) {
    this.couplingGraph = new DomainCouplingGraph(
      deps.graphStore,
      deps.retrievalConfig?.pathDepth ?? 3,
    );
    this.retriever = new HybridRetriever(deps.vectorStore, {
      primary:
        deps.retrievalConfig?.primaryTopK ?? 8,
      related:
        deps.retrievalConfig?.relatedTopK ?? 6,
      constraint:
        deps.retrievalConfig?.constraintTopK ?? 4,
    });
    this.pathRag = new PathRagAdapter(
      new PathRagEvidenceAdapter(deps.graphStore),
    );
    this.generator = new ConstrainedGenerator(deps.answerProvider ?? null);
    this.hippoRag = new HippoRagAdapter(
      new HippoRagExpansionAdapter(
        deps.retrievalConfig?.hippoExpansionLimit ?? 12,
      ),
    );
  }

  async query(query: UserQuery): Promise<{ answer: StructuredAnswer; trace: PipelineTrace }> {
    const fastMode = isPretoolFast(query);
    const decomposed = this.decomposer.run(query);
    const routed = this.router.run(decomposed);
    const coupledConcepts = fastMode
      ? (await this.couplingGraph.expand(routed, decomposed)).slice(0, 6)
      : await this.couplingGraph.expand(routed, decomposed);
    const retrievalPlan = this.planner.run(query, decomposed, routed, coupledConcepts);
    const retrievedChunks = this.reranker.run(
      await this.retriever.run(retrievalPlan, fastMode),
    );
    const evidenceChunks = fastMode ? retrievedChunks.slice(0, 6) : retrievedChunks;
    const mapped = await Promise.all(
      evidenceChunks.map(chunk => this.deps.graphStore.mapChunkToGraph(chunk)),
    );
    const expandedMappings = fastMode
      ? await this.hippoRag.expand(mapped.slice(0, 4))
      : await this.hippoRag.expand(mapped);
    const paths = await this.pathRag.run(expandedMappings);
    if (!fastMode) {
      await this.deps.graphStore.saveEvidenceSubgraph(query.id, expandedMappings, paths);
    }
    const evidence = this.labeler.run(this.normalizer.run(evidenceChunks));
    const consistency = this.checker.run(evidence, paths);
    if (!isScopeSupported(query, routed, evidence)) {
      consistency.hasInsufficientEvidence = true;
      consistency.issues = Array.from(new Set([
        ...consistency.issues,
        "query is outside the supported wiki knowledge boundary",
      ]));
    }
    const uncertainties = this.uncertainty.run(consistency, evidence);
    const evidenceChain = this.chainBuilder.run(evidence, paths, uncertainties);
    const answer = await this.generator.run(query, evidenceChain, consistency);

    return {
      answer,
      trace: {
        decomposed,
        routed,
        coupledConcepts,
        retrievalPlan,
        retrievedChunks,
        evidence,
        paths,
        consistency,
      },
    };
  }
}

function summarizeContent(content: string): string {
  const normalized = content.replace(/\s+/g, " ").trim();
  return normalized.length > 160 ? `${normalized.slice(0, 157)}...` : normalized;
}

function isPretoolFast(query: UserQuery): boolean {
  return query.executionMode === "pretool-fast";
}

function isScopeSupported(
  query: UserQuery,
  routed: RoutedDomains,
  evidence: EvidenceRecord[],
): boolean {
  const topEvidence = evidence.slice(0, 5);
  if (topEvidence.length === 0) {
    return false;
  }

  const queryTokens = tokenize(query.text);
  const evidenceTokens = new Set(
    topEvidence
      .flatMap(item => tokenize(`${item.domainTag} ${item.content}`)),
  );
  const overlap = queryTokens.filter(token => evidenceTokens.has(token)).length;
  const overlapRatio = queryTokens.length > 0 ? overlap / queryTokens.length : 0;
  const hasExplicitDomainSupport =
    routed.mainDomains.length > 0 &&
    topEvidence.some(item => routed.mainDomains.includes(item.domainTag));
  const outOfScopeSignal = topEvidence.some(item =>
    item.sourceTag.toLowerCase().includes("out of scope") ||
    item.content.toLowerCase().includes("general-purpose chatbot detached from the wiki"),
  );

  if (hasExplicitDomainSupport) {
    return true;
  }
  if (outOfScopeSignal && routed.mainDomains.length === 0) {
    return false;
  }
  return overlapRatio >= 0.6;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(token => token.length > 2 && !QUERY_STOPWORDS.has(token));
}

const QUERY_STOPWORDS = new Set([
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
  "does",
  "into",
  "onto",
  "about",
  "between",
  "through",
  "have",
  "has",
  "had",
  "will",
  "would",
  "could",
  "should",
]);

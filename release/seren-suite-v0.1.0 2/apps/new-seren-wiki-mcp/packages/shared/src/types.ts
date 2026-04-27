export type KnowledgeDomain = string;
export type QueryExecutionMode = "standard" | "pretool-fast";
export type EvidenceRole =
  | "definition"
  | "principle"
  | "mechanism"
  | "constraint"
  | "example"
  | "conclusion";

export type RelationTag =
  | "supports"
  | "depends_on"
  | "conflicts"
  | "complements";

export interface UserQuery {
  id: string;
  text: string;
  allowedSources: string[];
  executionMode?: QueryExecutionMode;
}

export interface DecomposedQuery {
  mainQuestion: string;
  conceptVariables: string[];
  constraints: string[];
  outputGoals: string[];
  subQueries: string[];
}

export interface RoutedDomains {
  mainDomains: KnowledgeDomain[];
  relatedDomains: KnowledgeDomain[];
  excludedDomains: KnowledgeDomain[];
}

export interface CoupledConcept {
  sourceConcept: string;
  targetConcept: string;
  relation:
    | "depends_on"
    | "affects"
    | "constrains"
    | "is_example_of";
  score: number;
}

export interface RetrievalTask {
  id: string;
  lane: "primary" | "related" | "constraint";
  query: string;
  domains: KnowledgeDomain[];
  filters: Record<string, string | string[]>;
}

export interface ChunkRecord {
  chunkId: string;
  docId: string;
  pageId: string;
  text: string;
  title: string;
  domain: string;
  subdomain?: string;
  role?: EvidenceRole;
  entities: string[];
  keywords: string[];
  source: string;
  section: string;
  version: string;
  headingPath: string[];
  score?: number;
}

export interface CandidateNodeMapping {
  chunk: ChunkRecord;
  pageIds: string[];
  conceptIds: string[];
  entityIds: string[];
}

export interface EvidenceRecord {
  evidenceId: string;
  chunkId: string;
  content: string;
  domainTag: string;
  roleTag: EvidenceRole | "unknown";
  relationTags: RelationTag[];
  sourceTag: string;
  confidence: number;
  pageId?: string;
  conceptIds: string[];
  entityIds: string[];
}

export interface EvidencePath {
  pathId: string;
  nodeIds: string[];
  relationTypes: string[];
  explanation: string;
  confidence: number;
}

export interface EvidenceChain {
  summary: string;
  confirmedConclusions: string[];
  supportingEvidence: EvidenceRecord[];
  paths: EvidencePath[];
  uncertainties: string[];
  traceableSources: string[];
}

export interface ConsistencyResult {
  hasConflict: boolean;
  hasInsufficientEvidence: boolean;
  issues: string[];
}

export interface StructuredAnswer {
  answer: string;
  confirmedConclusions: string[];
  evidenceChain: EvidenceChain;
  relatedKnowledgeExplanation: string[];
  conflictsOrUncertainties: string[];
  traceableSources: string[];
}

export interface PipelineTrace {
  decomposed: DecomposedQuery;
  routed: RoutedDomains;
  coupledConcepts: CoupledConcept[];
  retrievalPlan: RetrievalTask[];
  retrievedChunks: ChunkRecord[];
  evidence: EvidenceRecord[];
  paths: EvidencePath[];
  consistency: ConsistencyResult;
}

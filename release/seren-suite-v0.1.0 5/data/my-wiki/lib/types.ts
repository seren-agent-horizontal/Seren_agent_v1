export type AgentMode = "custom" | "ingest" | "query" | "lint";

export type JobType = "ingest" | "query" | "lint";

export type JobStatus = "pending" | "running" | "completed" | "failed";

export type QueueJob = {
  id: string;
  type: JobType;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  payload: Record<string, unknown>;
  result?: string;
  error?: string;
  artifacts?: {
    completedSourceFile?: string;
    summaryPage?: string;
  };
};

export type WikiSummary = {
  counts: {
    sources: number;
    concepts: number;
    entities: number;
    syntheses: number;
  };
  overviewTheme: string;
  recentLogHeadings: string[];
  pendingSources: string[];
  recentJobs: QueueJob[];
};

export type WikiPageRecord = {
  id: string;
  title: string;
  type: "source" | "concept" | "entity" | "synthesis" | "maintenance" | "unknown";
  repoPath: string;
  wikiPath: string;
  href: string;
  slug: string[];
  updated: string;
  tags: string[];
  relatedPages: string[];
  excerpt: string;
  body: string;
};

export type WikiGraphNode = {
  id: string;
  label: string;
  type: WikiPageRecord["type"];
  href: string;
  excerpt: string;
  updated: string;
};

export type WikiGraphEdge = {
  id: string;
  source: string;
  target: string;
};

export type WikiGraph = {
  nodes: WikiGraphNode[];
  edges: WikiGraphEdge[];
};

export type WikiDataset = {
  pages: WikiPageRecord[];
  graph: WikiGraph;
  summary: WikiSummary;
};

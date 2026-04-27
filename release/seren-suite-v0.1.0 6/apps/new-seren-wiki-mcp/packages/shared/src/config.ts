export interface StructuredWikiConfig {
  wikiRoot: string;
  rawRoot: string;
  model: {
    provider: "auto" | "anthropic" | "openai" | "codex";
    baseUrl?: string;
    apiKey?: string;
    model: string;
    maxTokens: number;
    embeddingMode: "auto" | "api" | "llm-fingerprint";
    embeddingBaseUrl?: string;
    embeddingApiKey?: string;
    embeddingModel?: string;
  };
  qdrant: {
    url: string;
    collection: string;
    apiKey?: string;
    vectorSize: number;
  };
  neo4j: {
    url: string;
    database: string;
    username?: string;
    password?: string;
  };
  retrieval: {
    primaryTopK: number;
    relatedTopK: number;
    constraintTopK: number;
    pathDepth: number;
    hippoExpansionLimit: number;
  };
}

export function defaultConfig(): StructuredWikiConfig {
  return {
    wikiRoot: process.env.SEREN_WIKI_ROOT ?? "/Users/shiziyu/Desktop/mm-agent-suite/my-wiki/wiki",
    rawRoot: process.env.SEREN_RAW_ROOT ?? "/Users/shiziyu/Desktop/mm-agent-suite/my-wiki/raw",
    model: {
      provider: (process.env.SEREN_MODEL_PROVIDER as StructuredWikiConfig["model"]["provider"] | undefined) ?? "auto",
      baseUrl: process.env.SEREN_LLM_BASE_URL ??
        process.env.OPENAI_BASE_URL ??
        process.env.ANTHROPIC_BASE_URL,
      apiKey: process.env.SEREN_LLM_API_KEY ??
        process.env.OPENAI_API_KEY ??
        process.env.ANTHROPIC_API_KEY,
      model: process.env.SEREN_LLM_MODEL ??
        process.env.OPENAI_MODEL ??
        process.env.ANTHROPIC_MODEL ??
        "seren-default-model",
      maxTokens: Number(process.env.SEREN_LLM_MAX_TOKENS ?? 800),
      embeddingMode: (process.env.SEREN_EMBEDDING_MODE as StructuredWikiConfig["model"]["embeddingMode"] | undefined) ?? "auto",
      embeddingBaseUrl: process.env.SEREN_EMBEDDING_BASE_URL ?? process.env.OPENAI_BASE_URL,
      embeddingApiKey: process.env.SEREN_EMBEDDING_API_KEY ?? process.env.OPENAI_API_KEY,
      embeddingModel: process.env.SEREN_EMBEDDING_MODEL ?? process.env.OPENAI_EMBEDDING_MODEL,
    },
    qdrant: {
      url: process.env.QDRANT_URL ?? "http://127.0.0.1:6333",
      collection: process.env.QDRANT_COLLECTION ?? "wiki_chunks",
      apiKey: process.env.QDRANT_API_KEY,
      vectorSize: Number(process.env.QDRANT_VECTOR_SIZE ?? 1536),
    },
    neo4j: {
      url: process.env.NEO4J_HTTP_URL ?? "http://127.0.0.1:7474",
      database: process.env.NEO4J_DATABASE ?? "neo4j",
      username: process.env.NEO4J_USERNAME,
      password: process.env.NEO4J_PASSWORD,
    },
    retrieval: {
      primaryTopK: Number(process.env.RETRIEVAL_PRIMARY_TOP_K ?? 8),
      relatedTopK: Number(process.env.RETRIEVAL_RELATED_TOP_K ?? 6),
      constraintTopK: Number(process.env.RETRIEVAL_CONSTRAINT_TOP_K ?? 4),
      pathDepth: Number(process.env.RETRIEVAL_PATH_DEPTH ?? 3),
      hippoExpansionLimit: Number(process.env.HIPPO_EXPANSION_LIMIT ?? 12),
    },
  };
}

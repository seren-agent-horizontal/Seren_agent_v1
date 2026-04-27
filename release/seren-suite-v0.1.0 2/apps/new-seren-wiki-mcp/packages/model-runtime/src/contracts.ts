import type { ConsistencyResult, EvidenceChain, UserQuery } from "../../shared/src/types.js";

export interface EmbeddingProvider {
  readonly kind: string;
  embed(text: string): Promise<number[]>;
}

export interface AnswerSynthesisProvider {
  readonly kind: string;
  synthesize(input: {
    query: UserQuery;
    evidenceChain: EvidenceChain;
    consistency: ConsistencyResult;
  }): Promise<string>;
}

export interface LanguageModelClient {
  readonly kind: string;
  generateText(input: {
    system: string;
    user: string;
    maxTokens?: number;
  }): Promise<string>;
}

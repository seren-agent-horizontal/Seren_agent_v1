import { spawn } from "node:child_process";
import { readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { StructuredWikiConfig } from "../../shared/src/config.js";
import type { ConsistencyResult, EvidenceChain, UserQuery } from "../../shared/src/types.js";
import type {
  AnswerSynthesisProvider,
  EmbeddingProvider,
  LanguageModelClient,
} from "./contracts.js";

type JsonObject = Record<string, unknown>;

export function createLanguageModelClient(
  config: StructuredWikiConfig["model"],
): LanguageModelClient | null {
  const provider = resolveProvider(config);
  if (provider === "codex") {
    return new CodexLanguageModelClient(config);
  }
  if (provider === "anthropic" && config.apiKey) {
    return new AnthropicLanguageModelClient(config);
  }
  if (provider === "openai" && config.apiKey) {
    return new OpenAiLanguageModelClient(config);
  }
  return null;
}

export function createEmbeddingProvider(
  config: StructuredWikiConfig,
  client: LanguageModelClient | null,
): EmbeddingProvider {
  const canUseEmbeddingApi =
    !!config.model.embeddingApiKey &&
    !!config.model.embeddingModel &&
    (config.model.embeddingMode === "api" || config.model.embeddingMode === "auto");

  if (canUseEmbeddingApi) {
    return new OpenAiEmbeddingProvider({
      baseUrl: config.model.embeddingBaseUrl ?? config.model.baseUrl ?? "https://api.openai.com/v1",
      apiKey: config.model.embeddingApiKey!,
      model: config.model.embeddingModel!,
      vectorSize: config.qdrant.vectorSize,
    });
  }

  if (client) {
    return new LlmFingerprintEmbeddingProvider(client, config.qdrant.vectorSize);
  }

  return new LexicalHashEmbeddingProvider(config.qdrant.vectorSize);
}

export function createAnswerSynthesisProvider(
  client: LanguageModelClient | null,
): AnswerSynthesisProvider | null {
  return client ? new LlmAnswerSynthesisProvider(client) : null;
}

class AnthropicLanguageModelClient implements LanguageModelClient {
  readonly kind = "anthropic";

  constructor(private readonly config: StructuredWikiConfig["model"]) {}

  async generateText(input: {
    system: string;
    user: string;
    maxTokens?: number;
  }): Promise<string> {
    const baseUrl = (this.config.baseUrl ?? "https://api.anthropic.com").replace(/\/$/, "");
    const response = await fetch(`${baseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": String(this.config.apiKey),
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: this.config.model,
        max_tokens: input.maxTokens ?? this.config.maxTokens,
        system: input.system,
        messages: [
          {
            role: "user",
            content: input.user,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic generation failed: ${response.status} ${await response.text()}`);
    }

    const json = (await response.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = json.content
      ?.filter(block => block.type === "text" && typeof block.text === "string")
      .map(block => block.text)
      .join("\n")
      .trim();
    if (!text) {
      throw new Error("Anthropic generation returned no text.");
    }
    return text;
  }
}

class OpenAiLanguageModelClient implements LanguageModelClient {
  readonly kind = "openai";

  constructor(private readonly config: StructuredWikiConfig["model"]) {}

  async generateText(input: {
    system: string;
    user: string;
    maxTokens?: number;
  }): Promise<string> {
    const baseUrl = normalizeOpenAiBaseUrl(this.config.baseUrl);
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${String(this.config.apiKey)}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: 0,
        max_tokens: input.maxTokens ?? this.config.maxTokens,
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.user },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI generation failed: ${response.status} ${await response.text()}`);
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error("OpenAI generation returned no text.");
    }
    return text;
  }
}

class CodexLanguageModelClient implements LanguageModelClient {
  readonly kind = "codex";

  constructor(private readonly config: StructuredWikiConfig["model"]) {}

  async generateText(input: {
    system: string;
    user: string;
    maxTokens?: number;
  }): Promise<string> {
    const outputPath = join(
      tmpdir(),
      `seren-wiki-mcp-codex-${Date.now()}-${Math.random().toString(36).slice(2)}.txt`,
    );
    const prompt = [
      input.system.trim(),
      "",
      input.user.trim(),
    ].join("\n");
    const args = [
      "exec",
      "--skip-git-repo-check",
      "--dangerously-bypass-approvals-and-sandbox",
      "-C",
      process.cwd(),
      "-m",
      this.config.model,
      "-o",
      outputPath,
      prompt,
    ];

    try {
      await new Promise<void>((resolve, reject) => {
        const child = spawn("codex", args, {
          cwd: process.cwd(),
          env: process.env,
          stdio: ["ignore", "pipe", "pipe"],
        });

        let stdout = "";
        let stderr = "";
        child.stdout.on("data", chunk => {
          stdout += String(chunk);
        });
        child.stderr.on("data", chunk => {
          stderr += String(chunk);
        });
        child.on("error", reject);
        child.on("close", code => {
          if (code !== 0) {
            reject(new Error(stderr.trim() || stdout.trim() || `Codex exited with code ${code}.`));
            return;
          }
          resolve();
        });
      });

      const text = (await readFile(outputPath, "utf8")).trim();
      if (!text) {
        throw new Error("Codex generation returned no text.");
      }
      return text;
    } finally {
      await rm(outputPath, { force: true }).catch(() => undefined);
    }
  }
}

class OpenAiEmbeddingProvider implements EmbeddingProvider {
  readonly kind = "openai-embedding-api";

  constructor(
    private readonly config: {
      baseUrl: string;
      apiKey: string;
      model: string;
      vectorSize: number;
    },
  ) {}

  async embed(text: string): Promise<number[]> {
    const response = await fetch(`${normalizeOpenAiBaseUrl(this.config.baseUrl)}/embeddings`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        input: text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Embedding API failed: ${response.status} ${await response.text()}`);
    }

    const json = (await response.json()) as {
      data?: Array<{ embedding?: number[] }>;
    };
    const embedding = json.data?.[0]?.embedding;
    if (!Array.isArray(embedding) || embedding.length === 0) {
      throw new Error("Embedding API returned no vector.");
    }
    return normalizeVector(embedding, this.config.vectorSize);
  }
}

class LlmFingerprintEmbeddingProvider implements EmbeddingProvider {
  readonly kind = "llm-fingerprint";

  constructor(
    private readonly client: LanguageModelClient,
    private readonly vectorSize: number,
  ) {}

  async embed(text: string): Promise<number[]> {
    try {
      const response = await this.client.generateText({
        system: [
          "You convert text into a compact semantic fingerprint for retrieval.",
          "Return JSON only.",
          'Format: {"concepts":[{"term":"...", "weight":0.0}]}',
          "Use 8 to 24 concepts. Weights must be between 0 and 1.",
        ].join(" "),
        user: text,
        maxTokens: 300,
      });
      const parsed = safeParseJson(response) as {
        concepts?: Array<{ term?: string; weight?: number }>;
      } | null;
      const concepts = parsed?.concepts?.filter(item =>
        typeof item.term === "string" && typeof item.weight === "number",
      );
      if (!concepts || concepts.length === 0) {
        return lexicalHashVector(text, this.vectorSize);
      }

      const vector = new Array<number>(this.vectorSize).fill(0);
      for (const concept of concepts) {
        const weight = Math.max(0, Math.min(1, Number(concept.weight)));
        const terms = concept.term!.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
        for (const term of terms) {
          const index = stableHash(term) % this.vectorSize;
          vector[index] += weight;
        }
      }
      return normalizeVector(vector, this.vectorSize);
    } catch {
      return lexicalHashVector(text, this.vectorSize);
    }
  }
}

class LexicalHashEmbeddingProvider implements EmbeddingProvider {
  readonly kind = "lexical-hash";

  constructor(private readonly vectorSize: number) {}

  async embed(text: string): Promise<number[]> {
    return lexicalHashVector(text, this.vectorSize);
  }
}

class LlmAnswerSynthesisProvider implements AnswerSynthesisProvider {
  readonly kind = "llm-answer-synthesis";

  constructor(private readonly client: LanguageModelClient) {}

  async synthesize(input: {
    query: UserQuery;
    evidenceChain: EvidenceChain;
    consistency: ConsistencyResult;
  }): Promise<string> {
    const topEvidence = input.evidenceChain.supportingEvidence.slice(0, 6);
    const prompt = [
      `Question: ${input.query.text}`,
      "",
      "Evidence:",
      ...topEvidence.map((item, index) =>
        `${index + 1}. [${item.sourceTag}] (${item.roleTag}, confidence=${item.confidence.toFixed(2)}) ${item.content}`,
      ),
      "",
      `Uncertainties: ${input.evidenceChain.uncertainties.join("; ") || "none"}`,
      `Conflicts: ${input.consistency.hasConflict ? "yes" : "no"}`,
      "",
      "Write a concise answer using only the evidence above.",
      "Do not add facts that are not explicitly supported.",
      "If uncertainty exists, say so directly.",
    ].join("\n");

    return this.client.generateText({
      system: "You are the constrained answer generator for seren-wiki-mcp. Stay inside the provided evidence only.",
      user: prompt,
      maxTokens: 400,
    });
  }
}

function resolveProvider(
  config: StructuredWikiConfig["model"],
): "anthropic" | "openai" | "codex" | null {
  if (config.provider === "codex") return "codex";
  if (config.provider === "anthropic") return "anthropic";
  if (config.provider === "openai") return "openai";
  if (process.env.OPENAI_API_KEY || process.env.OPENAI_BASE_URL) return "openai";
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_BASE_URL) return "anthropic";
  return null;
}

function normalizeOpenAiBaseUrl(baseUrl?: string): string {
  const normalized = (baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");
  return normalized.endsWith("/v1") ? normalized : `${normalized}/v1`;
}

function lexicalHashVector(text: string, vectorSize: number): number[] {
  const vector = new Array<number>(vectorSize).fill(0);
  for (const token of text.toLowerCase().split(/[^a-z0-9]+/).filter(token => token.length > 2)) {
    const index = stableHash(token) % vectorSize;
    vector[index] += 1;
  }
  return normalizeVector(vector, vectorSize);
}

function normalizeVector(values: number[], vectorSize: number): number[] {
  const next = values.slice(0, vectorSize);
  while (next.length < vectorSize) {
    next.push(0);
  }
  const norm = Math.sqrt(next.reduce((sum, value) => sum + (value * value), 0)) || 1;
  return next.map(value => Number((value / norm).toFixed(8)));
}

function stableHash(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function safeParseJson(text: string): JsonObject | null {
  try {
    return JSON.parse(text) as JsonObject;
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) {
      return null;
    }
    try {
      return JSON.parse(match[0]) as JsonObject;
    } catch {
      return null;
    }
  }
}

import { promises as fs } from "node:fs";
import path from "node:path";
import type { StructuredWikiConfig } from "../../shared/src/config.js";
import { slugify } from "../../shared/src/ids.js";
import type { PipelineTrace, StructuredAnswer } from "../../shared/src/types.js";
import {
  FilesystemPageStore,
  LocalLexicalChunkStore,
  Neo4jGraphTraversalStore,
  QdrantChunkStore,
} from "../../storage/src/index.js";
import { StructuredWikiPipeline } from "../../orchestrator/src/pipeline.js";
import { WikiIngestPipeline, WikiSourceReader, ReindexWikiUseCase, QdrantWriter, Neo4jWriter } from "../../knowledge-runtime/src/index.js";
import {
  createAnswerSynthesisProvider,
  createEmbeddingProvider,
  createLanguageModelClient,
} from "../../model-runtime/src/index.js";

export class StructuredWikiService {
  private readonly pageStore: FilesystemPageStore;
  private readonly vectorStore: QdrantChunkStore;
  private readonly fastVectorStore: LocalLexicalChunkStore;
  private readonly graphStore: Neo4jGraphTraversalStore;
  private readonly pipeline: StructuredWikiPipeline;
  private readonly fastPipeline: StructuredWikiPipeline;
  private readonly reindexUseCase: ReindexWikiUseCase;
  private readonly ingest: WikiIngestPipeline;
  private readonly reader: WikiSourceReader;
  private readonly fastVectorHydration: Promise<void>;
  private readonly layersReady: Promise<void>;
  private readonly runtimeInfo: {
    provider: string | null;
    embeddingMode: string;
    answerSynthesisMode: string;
    model: string;
  };

  constructor(private readonly config: StructuredWikiConfig) {
    this.pageStore = new FilesystemPageStore(config.wikiRoot);
    const modelClient = createLanguageModelClient(config.model);
    const embeddingProvider = createEmbeddingProvider(config, modelClient);
    const answerProvider = createAnswerSynthesisProvider(modelClient);
    this.runtimeInfo = {
      provider: modelClient?.kind ?? null,
      embeddingMode: embeddingProvider.kind,
      answerSynthesisMode: answerProvider?.kind ?? "disabled",
      model: config.model.model,
    };
    this.vectorStore = new QdrantChunkStore(config.qdrant, embeddingProvider);
    this.fastVectorStore = new LocalLexicalChunkStore();
    this.graphStore = new Neo4jGraphTraversalStore(config.neo4j);
    this.pipeline = new StructuredWikiPipeline({
      vectorStore: this.vectorStore,
      graphStore: this.graphStore,
      pageStore: this.pageStore,
      retrievalConfig: config.retrieval,
      answerProvider,
    });
    this.fastPipeline = new StructuredWikiPipeline({
      vectorStore: this.fastVectorStore,
      graphStore: this.graphStore,
      pageStore: this.pageStore,
      retrievalConfig: config.retrieval,
      answerProvider: null,
    });

    this.ingest = new WikiIngestPipeline();
    this.reader = new WikiSourceReader(this.pageStore);
    this.reindexUseCase = new ReindexWikiUseCase(
      this.reader,
      this.ingest,
      new QdrantWriter(this.vectorStore),
      new Neo4jWriter(this.graphStore),
    );
    this.layersReady = this.ensureKnowledgeBaseLayers();
    this.fastVectorHydration = this.hydrateFastVectorStore();
  }

  async queryStructuredWiki(input: {
    queryId: string;
    query: string;
    allowedSources?: string[];
    executionMode?: "standard" | "pretool-fast";
  }): Promise<{ answer: StructuredAnswer; trace: PipelineTrace }> {
    const executionMode = input.executionMode ?? "standard";
    if (executionMode === "pretool-fast") {
      await this.fastVectorHydration;
      return this.fastPipeline.query({
        id: input.queryId,
        text: input.query,
        allowedSources: input.allowedSources ?? ["wiki"],
        executionMode,
      });
    }

    return this.pipeline.query({
      id: input.queryId,
      text: input.query,
      allowedSources: input.allowedSources ?? ["wiki"],
      executionMode,
    });
  }

  async inspectQueryPlan(input: {
    queryId: string;
    query: string;
  }): Promise<PipelineTrace["retrievalPlan"]> {
    const result = await this.queryStructuredWiki(input);
    return result.trace.retrievalPlan;
  }

  async inspectEvidenceChain(input: {
    queryId: string;
    query: string;
  }): Promise<StructuredAnswer["evidenceChain"]> {
    const result = await this.queryStructuredWiki(input);
    return result.answer.evidenceChain;
  }

  async inspectEvidenceGraph(input: {
    queryId: string;
    query: string;
  }): Promise<{
    evidence: PipelineTrace["evidence"];
    paths: PipelineTrace["paths"];
    consistency: PipelineTrace["consistency"];
  }> {
    const result = await this.queryStructuredWiki(input);
    return {
      evidence: result.trace.evidence,
      paths: result.trace.paths,
      consistency: result.trace.consistency,
    };
  }

  async getWikiPage(pageId: string): Promise<{ pageId: string; content: string } | null> {
    return this.pageStore.getPage(pageId);
  }

  async saveWikiSynthesis(input: {
    title: string;
    content: string;
    tags?: string[];
    relatedPages?: string[];
  }): Promise<{ wikiPath: string; repoPath: string }> {
    return this.pageStore.saveSynthesis(input);
  }

  async saveTurnArtifacts(input: {
    projectId: string;
    projectRoot?: string;
    query: string;
    assistantAnswer: string;
    referencedFiles?: string[];
    diagramRefs?: string[];
    traceableSources?: string[];
    confirmedConclusions?: string[];
    conflictsOrUncertainties?: string[];
  }): Promise<{ wikiPath: string; repoPath: string }> {
    await this.layersReady;
    const timestamp = new Date();
    const slug = slugify(input.query).slice(0, 64) || "turn-artifact";
    const fileName = `${timestamp.toISOString().slice(0, 10)}_${slug}.md`;
    const relativePath = path.posix.join(
      "engineering-assets",
      "projects",
      slugify(input.projectId) || "default-project",
      "turns",
      fileName,
    );
    const markdown = this.renderTurnArtifactMarkdown(input, timestamp);
    await this.writeWikiDocument(relativePath, markdown);
    return { wikiPath: relativePath, repoPath: `wiki/${relativePath}` };
  }

  async generateProjectSkills(input: {
    projectId: string;
    projectRoot: string;
    projectTitle?: string;
    summary: string;
    steps: string[];
    relatedFiles?: string[];
  }): Promise<{
    generatedSkillFiles: string[];
    knowledgeBaseSkillFiles: string[];
    wikiPath: string;
    repoPath: string;
  }> {
    await this.layersReady;
    const normalizedProjectId = slugify(input.projectId) || "default-project";
    const skillsDir = path.join(
      input.projectRoot,
      ".seren",
      "skills",
      "generated",
      normalizedProjectId,
    );
    await fs.mkdir(skillsDir, { recursive: true });

    const skillSpecs = this.buildSkillSpecs(input);
    const generatedSkillFiles: string[] = [];
    const knowledgeBaseSkillFiles: string[] = [];
    for (const spec of skillSpecs) {
      const fileName = `${slugify(spec.name)}.md`;
      const skillFile = path.join(skillsDir, fileName);
      const skillMarkdown = this.renderSkillMarkdown(spec);
      await fs.writeFile(skillFile, skillMarkdown, "utf8");
      generatedSkillFiles.push(skillFile);
      const knowledgeBaseSkillPath = path.posix.join(
        "skills",
        "projects",
        normalizedProjectId,
        "generated",
        fileName,
      );
      await this.writeWikiDocument(knowledgeBaseSkillPath, skillMarkdown);
      knowledgeBaseSkillFiles.push(knowledgeBaseSkillPath);
    }

    const catalogPath = path.posix.join(
      "skills",
      "projects",
      normalizedProjectId,
      "catalogs",
      `${new Date().toISOString().slice(0, 10)}_skills.md`,
    );
    const catalogMarkdown = this.renderSkillCatalogMarkdown(
      input,
      generatedSkillFiles.map(file => path.basename(file)),
      knowledgeBaseSkillFiles,
    );
    await this.writeWikiDocument(catalogPath, catalogMarkdown);

    return {
      generatedSkillFiles,
      knowledgeBaseSkillFiles,
      wikiPath: catalogPath,
      repoPath: `wiki/${catalogPath}`,
    };
  }

  async reindexWiki(): Promise<{ indexedDocuments: number; indexedChunks: number }> {
    await this.layersReady;
    const result = await this.reindexUseCase.run();
    await this.hydrateFastVectorStore();
    return result;
  }

  getRuntimeInfo(): {
    provider: string | null;
    embeddingMode: string;
    answerSynthesisMode: string;
    model: string;
    wikiRoot: string;
    qdrantCollection: string;
    neo4jDatabase: string;
  } {
    return {
      ...this.runtimeInfo,
      wikiRoot: this.config.wikiRoot,
      qdrantCollection: this.config.qdrant.collection,
      neo4jDatabase: this.config.neo4j.database,
    };
  }

  private async hydrateFastVectorStore(): Promise<void> {
    await this.layersReady;
    const docs = await this.reader.listDocuments();
    for (const doc of docs) {
      const knowledge = this.ingest.run(doc);
      await this.fastVectorStore.upsertChunks(knowledge.chunks);
    }
  }

  private renderTurnArtifactMarkdown(
    input: {
      projectId: string;
      query: string;
      assistantAnswer: string;
      referencedFiles?: string[];
      diagramRefs?: string[];
      traceableSources?: string[];
      confirmedConclusions?: string[];
      conflictsOrUncertainties?: string[];
    },
    timestamp: Date,
  ): string {
    const frontmatter = [
      `title: "${escapeYaml(`Turn Artifact ${input.projectId}`)}"`,
      `type: "turn-artifact"`,
      `project: "${escapeYaml(input.projectId)}"`,
      `updated: "${timestamp.toISOString()}"`,
      `tags: ["turn-artifact", "project-log"]`,
    ].join("\n");

    return [
      "---",
      frontmatter,
      "---",
      "",
      "## User Query",
      "",
      input.query.trim(),
      "",
      "## Assistant Answer",
      "",
      input.assistantAnswer.trim(),
      "",
      renderListSection("## Referenced Files", input.referencedFiles),
      renderListSection("## Diagram References", input.diagramRefs),
      renderListSection("## Confirmed Conclusions", input.confirmedConclusions),
      renderListSection("## Conflicts Or Uncertainties", input.conflictsOrUncertainties),
      renderListSection("## Traceable Sources", input.traceableSources),
      "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  private buildSkillSpecs(input: {
    projectId: string;
    projectTitle?: string;
    summary: string;
    steps: string[];
    relatedFiles?: string[];
  }): Array<{ name: string; description: string; whenToUse: string; body: string }> {
    const title = input.projectTitle ?? input.projectId;
    const steps = input.steps.filter(Boolean);
    const relatedFiles = input.relatedFiles?.filter(Boolean) ?? [];

    return [
      {
        name: `${title} implementation playbook`,
        description: `Reusable implementation workflow for ${title}.`,
        whenToUse: `Use when a new project resembles ${title} and needs a proven implementation sequence.`,
        body: [
          `Follow this implementation pattern for ${title}.`,
          "",
          "## Steps",
          ...steps.map((step, index) => `${index + 1}. ${step}`),
          ...(relatedFiles.length > 0
            ? ["", "## Related Files", ...relatedFiles.map(file => `- ${file}`)]
            : []),
        ].join("\n"),
      },
      {
        name: `${title} verification checklist`,
        description: `Verification and closeout checklist for ${title}.`,
        whenToUse: `Use after implementing work similar to ${title} to verify outcomes and capture follow-ups.`,
        body: [
          `Use this checklist to verify work patterned after ${title}.`,
          "",
          "## Checklist",
          "- Confirm the primary user flow works end to end.",
          "- Verify retrieval / storage outputs are traceable.",
          "- Record unresolved risks and follow-up tasks.",
          "- Save a synthesis back into the project wiki if the result is reusable.",
          ...(steps.length > 0
            ? ["", "## Original Step Sequence", ...steps.map((step, index) => `${index + 1}. ${step}`)]
            : []),
        ].join("\n"),
      },
    ];
  }

  private renderSkillMarkdown(spec: {
    name: string;
    description: string;
    whenToUse: string;
    body: string;
  }): string {
    return [
      "---",
      `name: ${spec.name}`,
      `description: ${spec.description}`,
      `when_to_use: ${spec.whenToUse}`,
      `user-invocable: true`,
      "---",
      "",
      spec.body.trim(),
      "",
    ].join("\n");
  }

  private renderSkillCatalogMarkdown(
    input: {
      projectId: string;
      projectTitle?: string;
      summary: string;
      steps: string[];
      relatedFiles?: string[];
    },
    generatedSkillFiles: string[],
    knowledgeBaseSkillFiles: string[],
  ): string {
    const frontmatter = [
      `title: "${escapeYaml(`${input.projectTitle ?? input.projectId} Skills Catalog`)}"`,
      `type: "project-skills"`,
      `project: "${escapeYaml(input.projectId)}"`,
      `updated: "${new Date().toISOString()}"`,
      `tags: ["project-skills", "skill-catalog", "skills-layer"]`,
    ].join("\n");

    return [
      "---",
      frontmatter,
      "---",
      "",
      "## Project Summary",
      "",
      input.summary.trim(),
      "",
      renderListSection("## Project Steps", input.steps),
      renderListSection("## Generated Skills", generatedSkillFiles),
      renderListSection("## Knowledge Base Skill Pages", knowledgeBaseSkillFiles),
      renderListSection("## Related Files", input.relatedFiles),
      "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  private async writeWikiDocument(relativePath: string, markdown: string): Promise<void> {
    const fullPath = path.join(this.config.wikiRoot, relativePath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, markdown, "utf8");

    const doc = {
      docId: relativePath.replace(/\.md$/, ""),
      pageId: relativePath,
      title: extractTitleFromMarkdown(relativePath, markdown),
      source: "wiki",
      version: "v1",
      markdown: markdown.replace(/^---\n[\s\S]*?\n---\n?/, "").trim(),
      docType: extractFrontmatterField(markdown, "type"),
      tags: extractFrontmatterList(markdown, "tags"),
      relatedPages: undefined,
    };
    const knowledge = this.ingest.run(doc);
    await this.fastVectorStore.upsertChunks(knowledge.chunks);
    await this.vectorStore.upsertChunks(knowledge.chunks);
    for (const chunk of knowledge.chunks) {
      await this.graphStore.upsertIngestedChunk(chunk);
    }
    for (const concept of knowledge.concepts) {
      const chunk = knowledge.chunks.find(item =>
        concept.conceptId.startsWith(`concept-${item.chunkId}`)
      );
      if (!chunk) continue;
      await this.graphStore.upsertConcept(chunk, {
        name: concept.name,
        relation: concept.relations[0]
          ? {
              target: concept.relations[0].targetConceptId,
              type: concept.relations[0].relation.toUpperCase(),
            }
          : undefined,
      });
    }
  }

  private async ensureKnowledgeBaseLayers(): Promise<void> {
    const wikiDirs = [
      "retrieval",
      path.posix.join("retrieval", "chunks"),
      path.posix.join("retrieval", "metadata"),
      path.posix.join("graph", "concepts"),
      path.posix.join("graph", "entities"),
      path.posix.join("graph", "domains"),
      path.posix.join("graph", "evidence"),
      path.posix.join("graph", "projects"),
      path.posix.join("graph", "skills"),
      path.posix.join("engineering-assets", "projects"),
      path.posix.join("engineering-assets", "project-logs"),
      path.posix.join("engineering-assets", "decisions"),
      path.posix.join("engineering-assets", "outputs"),
      path.posix.join("engineering-assets", "closeouts"),
      path.posix.join("engineering-assets", "source-summaries"),
      path.posix.join("engineering-assets", "maintenance"),
      path.posix.join("engineering-assets", "syntheses"),
      path.posix.join("skills", "projects"),
      path.posix.join("skills", "manual"),
      path.posix.join("skills", "generated"),
    ];
    const rawDirs = [
      "sources",
      "project-docs",
      "screenshots",
      "charts",
      "conversations",
      "code-snippets",
      "assets",
    ];

    await Promise.all([
      ...wikiDirs.map(dir => fs.mkdir(path.join(this.config.wikiRoot, dir), { recursive: true })),
      ...rawDirs.map(dir => fs.mkdir(path.join(this.config.rawRoot, dir), { recursive: true })),
    ]);
  }
}

function renderListSection(title: string, items: string[] | undefined): string {
  if (!items || items.length === 0) {
    return "";
  }
  return [title, "", ...items.map(item => `- ${item}`), ""].join("\n");
}

function extractTitleFromMarkdown(relativePath: string, markdown: string): string {
  return (
    extractFrontmatterField(markdown, "title") ??
    markdown.match(/^##\s+(.+)$/m)?.[1]?.trim() ??
    relativePath.replace(/\.md$/, "")
  );
}

function extractFrontmatterField(markdown: string, field: string): string | undefined {
  const match = markdown.match(new RegExp(`^${field}:\\s*["']?(.+?)["']?\\s*$`, "m"));
  return match?.[1]?.trim();
}

function extractFrontmatterList(markdown: string, field: string): string[] | undefined {
  const inlineMatch = markdown.match(new RegExp(`^${field}:\\s*\\[(.*?)\\]\\s*$`, "m"))?.[1];
  if (!inlineMatch) {
    return undefined;
  }
  const list = inlineMatch
    .split(",")
    .map(item => item.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
  return list.length > 0 ? list : undefined;
}

function escapeYaml(value: string): string {
  return value.replace(/"/g, '\\"');
}

import { defaultConfig } from "../../../packages/shared/src/config.js";
import { StructuredWikiService } from "../../../packages/service/src/index.js";

export class StructuredWikiMcpServer {
  constructor(
    private readonly service: StructuredWikiService,
  ) {}

  listTools(): string[] {
    return [
      "query_structured_wiki",
      "inspect_query_plan",
      "inspect_evidence_graph",
      "inspect_evidence_chain",
      "inspect_runtime",
      "get_wiki_page",
      "save_wiki_synthesis",
      "save_turn_artifacts",
      "generate_project_skills",
      "reindex_wiki",
    ];
  }

  async callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    if (name === "query_structured_wiki") {
      const executionMode =
        args.executionMode === "pretool-fast" || args.fastMode === true
          ? "pretool-fast"
          : "standard";
      return this.service.queryStructuredWiki({
        queryId: String(args.queryId ?? "query-1"),
        query: String(args.query ?? ""),
        allowedSources: Array.isArray(args.allowedSources)
          ? args.allowedSources.map(String)
          : ["wiki"],
        executionMode,
      });
    }

    if (name === "inspect_query_plan") {
      return this.service.inspectQueryPlan({
        queryId: String(args.queryId ?? "query-1"),
        query: String(args.query ?? ""),
      });
    }

    if (name === "inspect_evidence_chain") {
      return this.service.inspectEvidenceChain({
        queryId: String(args.queryId ?? "query-1"),
        query: String(args.query ?? ""),
      });
    }

    if (name === "inspect_evidence_graph") {
      return this.service.inspectEvidenceGraph({
        queryId: String(args.queryId ?? "query-1"),
        query: String(args.query ?? ""),
      });
    }

    if (name === "inspect_runtime") {
      return this.service.getRuntimeInfo();
    }

    if (name === "get_wiki_page") {
      return this.service.getWikiPage(String(args.pageId ?? ""));
    }

    if (name === "save_wiki_synthesis") {
      return this.service.saveWikiSynthesis({
        title: String(args.title ?? ""),
        content: String(args.content ?? ""),
        tags: Array.isArray(args.tags) ? args.tags.map(String) : undefined,
        relatedPages: Array.isArray(args.relatedPages)
          ? args.relatedPages.map(String)
          : undefined,
      });
    }

    if (name === "save_turn_artifacts") {
      return this.service.saveTurnArtifacts({
        projectId: String(args.projectId ?? "default-project"),
        projectRoot: typeof args.projectRoot === "string" ? args.projectRoot : undefined,
        query: String(args.query ?? ""),
        assistantAnswer: String(args.assistantAnswer ?? ""),
        referencedFiles: Array.isArray(args.referencedFiles)
          ? args.referencedFiles.map(String)
          : undefined,
        diagramRefs: Array.isArray(args.diagramRefs)
          ? args.diagramRefs.map(String)
          : undefined,
        traceableSources: Array.isArray(args.traceableSources)
          ? args.traceableSources.map(String)
          : undefined,
        confirmedConclusions: Array.isArray(args.confirmedConclusions)
          ? args.confirmedConclusions.map(String)
          : undefined,
        conflictsOrUncertainties: Array.isArray(args.conflictsOrUncertainties)
          ? args.conflictsOrUncertainties.map(String)
          : undefined,
      });
    }

    if (name === "generate_project_skills") {
      return this.service.generateProjectSkills({
        projectId: String(args.projectId ?? "default-project"),
        projectRoot: String(args.projectRoot ?? process.cwd()),
        projectTitle: typeof args.projectTitle === "string" ? args.projectTitle : undefined,
        summary: String(args.summary ?? ""),
        steps: Array.isArray(args.steps) ? args.steps.map(String) : [],
        relatedFiles: Array.isArray(args.relatedFiles)
          ? args.relatedFiles.map(String)
          : undefined,
      });
    }

    if (name === "reindex_wiki") {
      return this.service.reindexWiki();
    }

    throw new Error(`Unknown tool: ${name}`);
  }
}

export async function createDefaultServer(): Promise<StructuredWikiMcpServer> {
  const service = new StructuredWikiService(defaultConfig());
  return new StructuredWikiMcpServer(service);
}

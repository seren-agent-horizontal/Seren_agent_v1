import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod/v4";
import { createDefaultServer } from "./server.js";

function toToolResult(result: unknown): {
  content: Array<{ type: "text"; text: string }>;
  structuredContent?: Record<string, unknown>;
} {
  const text = JSON.stringify(result, null, 2);
  return {
    content: [{ type: "text", text }],
    structuredContent:
      result && typeof result === "object"
        ? (result as Record<string, unknown>)
        : { value: result },
  };
}

async function main(): Promise<void> {
  const structuredWikiServer = await createDefaultServer();

  const server = new McpServer({
    name: "seren-wiki-mcp",
    version: "0.1.0",
  });

  server.registerTool(
    "query_structured_wiki",
    {
      description:
        "Query the structured seren wiki runtime and return a constrained answer with evidence.",
      inputSchema: {
        queryId: z.string().optional(),
        query: z.string(),
        allowedSources: z.array(z.string()).optional(),
        executionMode: z.enum(["standard", "pretool-fast"]).optional(),
        fastMode: z.boolean().optional(),
      },
    },
    async args => {
      return toToolResult(
        await structuredWikiServer.callTool("query_structured_wiki", args),
      );
    },
  );

  server.registerTool(
    "inspect_query_plan",
    {
      description:
        "Inspect query decomposition, domain routing, and retrieval planning for a wiki query.",
      inputSchema: {
        queryId: z.string().optional(),
        query: z.string(),
      },
    },
    async args => {
      return toToolResult(
        await structuredWikiServer.callTool("inspect_query_plan", args),
      );
    },
  );

  server.registerTool(
    "inspect_evidence_graph",
    {
      description:
        "Inspect the structured evidence graph built for a wiki query.",
      inputSchema: {
        queryId: z.string().optional(),
        query: z.string(),
      },
    },
    async args => {
      return toToolResult(
        await structuredWikiServer.callTool("inspect_evidence_graph", args),
      );
    },
  );

  server.registerTool(
    "inspect_evidence_chain",
    {
      description:
        "Inspect the evidence chain built for a wiki query before final generation.",
      inputSchema: {
        queryId: z.string().optional(),
        query: z.string(),
      },
    },
    async args => {
      return toToolResult(
        await structuredWikiServer.callTool("inspect_evidence_chain", args),
      );
    },
  );

  server.registerTool(
    "inspect_runtime",
    {
      description:
        "Inspect the current model/embedding runtime mode inherited from Seren.",
      inputSchema: {},
    },
    async () => {
      return toToolResult(await structuredWikiServer.callTool("inspect_runtime", {}));
    },
  );

  server.registerTool(
    "get_wiki_page",
    {
      description: "Fetch a specific wiki page by page id.",
      inputSchema: {
        pageId: z.string(),
      },
    },
    async args => {
      return toToolResult(await structuredWikiServer.callTool("get_wiki_page", args));
    },
  );

  server.registerTool(
    "save_wiki_synthesis",
    {
      description:
        "Save a synthesized wiki page back into the seren wiki knowledge base.",
      inputSchema: {
        title: z.string(),
        content: z.string(),
        tags: z.array(z.string()).optional(),
        relatedPages: z.array(z.string()).optional(),
      },
    },
    async args => {
      return toToolResult(
        await structuredWikiServer.callTool("save_wiki_synthesis", args),
      );
    },
  );

  server.registerTool(
    "save_turn_artifacts",
    {
      description:
        "Save the current turn's query, answer, file references, and diagram references into the structured project wiki.",
      inputSchema: {
        projectId: z.string(),
        projectRoot: z.string().optional(),
        query: z.string(),
        assistantAnswer: z.string(),
        referencedFiles: z.array(z.string()).optional(),
        diagramRefs: z.array(z.string()).optional(),
        traceableSources: z.array(z.string()).optional(),
        confirmedConclusions: z.array(z.string()).optional(),
        conflictsOrUncertainties: z.array(z.string()).optional(),
      },
    },
    async args => {
      return toToolResult(
        await structuredWikiServer.callTool("save_turn_artifacts", args),
      );
    },
  );

  server.registerTool(
    "generate_project_skills",
    {
      description:
        "Generate reusable Seren skill markdown files from a completed project's summary and step sequence.",
      inputSchema: {
        projectId: z.string(),
        projectRoot: z.string(),
        projectTitle: z.string().optional(),
        summary: z.string(),
        steps: z.array(z.string()),
        relatedFiles: z.array(z.string()).optional(),
      },
    },
    async args => {
      return toToolResult(
        await structuredWikiServer.callTool("generate_project_skills", args),
      );
    },
  );

  server.registerTool(
    "reindex_wiki",
    {
      description:
        "Reindex the seren wiki from raw/wiki sources into chunk/vector/graph stores.",
      inputSchema: {},
    },
    async () => {
      return toToolResult(await structuredWikiServer.callTool("reindex_wiki", {}));
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(error => {
  console.error("seren-wiki-mcp server error:", error);
  process.exit(1);
});

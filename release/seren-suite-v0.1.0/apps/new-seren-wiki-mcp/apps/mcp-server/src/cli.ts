import { StructuredWikiService } from "../../../packages/service/src/index.js";
import { defaultConfig } from "../../../packages/shared/src/config.js";

async function main(): Promise<void> {
  const [command = "help", ...rest] = process.argv.slice(2);
  const service = new StructuredWikiService(defaultConfig());
  await service.reindexWiki();

  if (command === "reindex") {
    console.log(JSON.stringify(await service.reindexWiki(), null, 2));
    return;
  }

  if (command === "runtime-info") {
    console.log(JSON.stringify(service.getRuntimeInfo(), null, 2));
    return;
  }

  if (command === "get-page") {
    const pageId = rest[0];
    if (!pageId) {
      throw new Error("Usage: get-page <pageId>");
    }
    console.log(JSON.stringify(await service.getWikiPage(pageId), null, 2));
    return;
  }

  const query = rest.join(" ").trim();
  if (!query) {
    printHelp();
    return;
  }

  const queryId = `${command}-${Date.now()}`;

  if (command === "query") {
    console.log(
      JSON.stringify(
        await service.queryStructuredWiki({
          queryId,
          query,
          allowedSources: ["wiki"],
        }),
        null,
        2,
      ),
    );
    return;
  }

  if (command === "inspect-query-plan") {
    console.log(
      JSON.stringify(
        await service.inspectQueryPlan({
          queryId,
          query,
        }),
        null,
        2,
      ),
    );
    return;
  }

  if (command === "inspect-evidence-graph") {
    console.log(
      JSON.stringify(
        await service.inspectEvidenceGraph({
          queryId,
          query,
        }),
        null,
        2,
      ),
    );
    return;
  }

  if (command === "inspect-evidence-chain") {
    console.log(
      JSON.stringify(
        await service.inspectEvidenceChain({
          queryId,
          query,
        }),
        null,
        2,
      ),
    );
    return;
  }

  printHelp();
}

function printHelp(): void {
  console.log(
    [
      "Usage:",
      "  node dist/apps/mcp-server/src/cli.js reindex",
      "  node dist/apps/mcp-server/src/cli.js runtime-info",
      "  node dist/apps/mcp-server/src/cli.js query \"<question>\"",
      "  node dist/apps/mcp-server/src/cli.js inspect-query-plan \"<question>\"",
      "  node dist/apps/mcp-server/src/cli.js inspect-evidence-graph \"<question>\"",
      "  node dist/apps/mcp-server/src/cli.js inspect-evidence-chain \"<question>\"",
      "  node dist/apps/mcp-server/src/cli.js get-page <pageId>",
    ].join("\n"),
  );
}

void main();

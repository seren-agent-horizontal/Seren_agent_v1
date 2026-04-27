import { buildCustomPrompt, buildIngestPrompt, buildLintPrompt, buildQueryPrompt } from "@/lib/prompts";
import { runCodex } from "@/lib/codex";
import { wikiDir } from "@/lib/config";
import { JobType, QueueJob } from "@/lib/types";
import { writeJob } from "@/lib/jobs";
import { findSourceSummaryForSourceFile, getIndexMarkdown } from "@/lib/wiki";
import { promises as fs } from "node:fs";
import path from "node:path";

function getPromptForJob(type: JobType, payload: Record<string, unknown>) {
  if (type === "ingest") {
    return buildIngestPrompt(String(payload.sourceFile));
  }

  if (type === "query") {
    return buildQueryPrompt(String(payload.question), Boolean(payload.saveToSynthesis));
  }

  return buildLintPrompt();
}

export async function executeAgentTask(input: {
  mode: "custom" | JobType;
  prompt?: string;
  payload?: Record<string, unknown>;
}) {
  const prompt =
    input.mode === "custom"
      ? buildCustomPrompt(String(input.prompt ?? ""))
      : getPromptForJob(input.mode, input.payload ?? {});

  return await runCodex({ prompt });
}

export async function processJob(job: QueueJob) {
  const beforeState =
    job.type === "ingest"
      ? await captureIngestState(String(job.payload.sourceFile ?? ""))
      : null;
  job.status = "running";
  await writeJob(job);

  try {
    const result = await executeAgentTask({
      mode: job.type,
      payload: job.payload
    });

    if (job.type === "ingest") {
      const validation = await validateIngestResult(String(job.payload.sourceFile ?? ""), beforeState);
      job.artifacts = {
        completedSourceFile: String(job.payload.sourceFile ?? ""),
        summaryPage: validation.summaryPage
      };
    }

    job.status = "completed";
    job.result = result.lastMessage || result.stdout;
    await writeJob(job);
    return job;
  } catch (error) {
    job.status = "failed";
    job.error = error instanceof Error ? error.message : String(error);
    await writeJob(job);
    return job;
  }
}

async function captureIngestState(sourceFile: string) {
  const [indexText, logText, summaryPage] = await Promise.all([
    getIndexMarkdown(),
    fs.readFile(path.join(wikiDir, "log.md"), "utf8"),
    findSourceSummaryForSourceFile(sourceFile)
  ]);
  const summaryBody =
    summaryPage !== null
      ? await fs.readFile(path.join(wikiDir, summaryPage), "utf8").catch(() => "")
      : "";

  return {
    indexText: indexText ?? "",
    logText,
    summaryPage,
    summaryBody
  };
}

async function validateIngestResult(
  sourceFile: string,
  beforeState: { indexText: string; logText: string; summaryPage: string | null; summaryBody: string } | null
) {
  const [summaryPage, indexText, logText] = await Promise.all([
    findSourceSummaryForSourceFile(sourceFile),
    getIndexMarkdown(),
    fs.readFile(path.join(wikiDir, "log.md"), "utf8")
  ]);

  if (!summaryPage) {
    throw new Error(`Ingest validation failed: no source summary references ${sourceFile}.`);
  }

  const summaryBody = await fs.readFile(path.join(wikiDir, summaryPage), "utf8").catch(() => "");

  if (
    beforeState?.summaryPage === summaryPage &&
    beforeState.indexText === (indexText ?? "") &&
    beforeState.logText === logText &&
    beforeState.summaryBody === summaryBody
  ) {
    throw new Error(`Ingest validation failed: ${sourceFile} did not produce a durable wiki update.`);
  }

  return { summaryPage };
}

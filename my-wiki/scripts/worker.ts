import cron from "node-cron";
import { lintCron, workerPollMs } from "@/lib/config";
import { processJob } from "@/lib/agent-service";
import { createJob, findPendingJob, getCompletedIngestSourceFiles, hasPendingJob } from "@/lib/jobs";
import { promises as fs } from "node:fs";
import { rawSourcesDir } from "@/lib/config";

async function getPendingRawSources() {
  const completed = await getCompletedIngestSourceFiles();
  const entries = await fs.readdir(rawSourcesDir, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && entry.name !== "README.md")
    .map((entry) => `raw/sources/${entry.name}`)
    .filter((sourceFile) => !completed.has(sourceFile));
}

async function ensureIngestJobs() {
  const pendingSources = await getPendingRawSources();

  for (const sourceFile of pendingSources) {
    const exists = await hasPendingJob("ingest", (job) => job.payload.sourceFile === sourceFile);
    if (!exists) {
      await createJob("ingest", { sourceFile });
    }
  }
}

async function ensureLintJob() {
  const exists = await hasPendingJob("lint", () => true);
  if (!exists) {
    await createJob("lint", {});
  }
}

async function processNextJob() {
  const job = await findPendingJob();
  if (!job) {
    return;
  }

  await processJob(job);
}

async function tick() {
  await ensureIngestJobs();
  await processNextJob();
}

async function main() {
  if (process.argv.includes("--once")) {
    await tick();
    return;
  }

  cron.schedule(lintCron, () => {
    void ensureLintJob();
  });

  await tick();
  setInterval(() => {
    void tick();
  }, workerPollMs);
}

void main();

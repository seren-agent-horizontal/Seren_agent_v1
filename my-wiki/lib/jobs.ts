import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { jobsDir } from "@/lib/config";
import { ensureDir } from "@/lib/fs-utils";
import { QueueJob } from "@/lib/types";

function jobPath(id: string) {
  return path.join(jobsDir, `${id}.json`);
}

export async function createJob(type: QueueJob["type"], payload: QueueJob["payload"]) {
  await ensureDir(jobsDir);
  const now = new Date().toISOString();
  const job: QueueJob = {
    id: crypto.randomUUID(),
    type,
    status: "pending",
    createdAt: now,
    updatedAt: now,
    payload
  };

  await fs.writeFile(jobPath(job.id), JSON.stringify(job, null, 2));
  return job;
}

export async function readJob(id: string) {
  const text = await fs.readFile(jobPath(id), "utf8");
  return JSON.parse(text) as QueueJob;
}

export async function writeJob(job: QueueJob) {
  job.updatedAt = new Date().toISOString();
  await fs.writeFile(jobPath(job.id), JSON.stringify(job, null, 2));
}

export async function listJobs(limit?: number) {
  await ensureDir(jobsDir);
  const entries = await fs.readdir(jobsDir);
  const jobs = await Promise.all(
    entries
      .filter((entry) => entry.endsWith(".json"))
      .map(async (entry) => JSON.parse(await fs.readFile(path.join(jobsDir, entry), "utf8")) as QueueJob)
  );

  jobs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return typeof limit === "number" ? jobs.slice(0, limit) : jobs;
}

export async function findPendingJob() {
  const jobs = await listJobs();
  return jobs.find((job) => job.status === "pending");
}

export async function hasPendingJob(type: QueueJob["type"], matcher: (job: QueueJob) => boolean) {
  const jobs = await listJobs();
  return jobs.some((job) => (job.status === "pending" || job.status === "running") && job.type === type && matcher(job));
}

export async function getCompletedIngestSourceFiles() {
  const jobs = await listJobs();
  return new Set(
    jobs
      .filter((job) => job.type === "ingest" && job.status === "completed")
      .map((job) => job.artifacts?.completedSourceFile)
      .filter((value): value is string => typeof value === "string" && value.length > 0)
  );
}

import path from "node:path";

export const appRoot = process.cwd();
export const knowledgeRepoRoot = path.resolve(
  process.env.KNOWLEDGE_REPO_ROOT?.trim() || path.join(appRoot)
);
export const repoRoot = knowledgeRepoRoot;
export const rawSourcesDir = path.join(knowledgeRepoRoot, "raw", "sources");
export const rawAssetsDir = path.join(knowledgeRepoRoot, "raw", "assets");
export const wikiDir = path.join(knowledgeRepoRoot, "wiki");
export const jobsDir = path.join(appRoot, ".system", "jobs");
export const tempDir = path.join(appRoot, ".system", "tmp");
export const claudePath = path.join(knowledgeRepoRoot, "CLAUDE.md");

export const workerPollMs = Number(process.env.WORKER_POLL_MS ?? 15000);
export const lintCron = process.env.LINT_CRON ?? "0 3 * * *";
export const codexModel = process.env.CODEX_MODEL?.trim() || undefined;

import { JobType } from "@/lib/types";

function baseRules() {
  return [
    "Read CLAUDE.md and follow it strictly.",
    "Read wiki/index.md, wiki/log.md, and wiki/overview.md before acting.",
    "Never modify raw/ unless the task explicitly says a human-upload flow is writing a new source file.",
    "Write all wiki content in English.",
    "Update wiki/index.md and wiki/log.md for every wiki change."
  ].join("\n");
}

export function buildIngestPrompt(sourceFile: string) {
  return [
    baseRules(),
    `Process exactly one source file: ${sourceFile}.`,
    "Create or update the required wiki pages.",
    "If contradictions or new research gaps appear, update wiki/open-questions.md.",
    "Return a concise summary of what pages were created or updated."
  ].join("\n\n");
}

export function buildQueryPrompt(question: string, saveToSynthesis: boolean) {
  return [
    baseRules(),
    "Answer the user question using the wiki as the primary source of truth.",
    "Read wiki/index.md first, then the relevant wiki pages.",
    "Separate fact from interpretation and cite the wiki pages used.",
    saveToSynthesis
      ? "If the answer is reusable, save it to wiki/syntheses/, then update wiki/index.md and wiki/log.md."
      : "Do not save a synthesis unless it is clearly reusable and necessary.",
    `User question:\n${question}`
  ].join("\n\n");
}

export function buildLintPrompt() {
  return [
    baseRules(),
    "Lint the entire wiki.",
    "Identify contradictions, stale conclusions, orphan pages, missing promotions to concept/entity pages, and unresolved questions worth tracking.",
    "Create a report in wiki/maintenance/lint-reports/, then update wiki/index.md and wiki/log.md.",
    "Return the highest-priority issues you found."
  ].join("\n\n");
}

export function buildCustomPrompt(prompt: string) {
  return [baseRules(), prompt].join("\n\n");
}

export function describeJob(type: JobType, payload: Record<string, unknown>) {
  if (type === "ingest") {
    return `Ingest ${String(payload.sourceFile ?? "")}`;
  }

  if (type === "query") {
    return `Query ${String(payload.question ?? "")}`;
  }

  return "Lint wiki";
}

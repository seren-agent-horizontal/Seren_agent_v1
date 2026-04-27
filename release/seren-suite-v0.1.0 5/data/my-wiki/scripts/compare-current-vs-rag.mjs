#!/usr/bin/env node

import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { wikiBenchmarkQuestions } from "./wiki-benchmark.mjs";

const appRoot = process.cwd();
const knowledgeRoot = process.env.KNOWLEDGE_REPO_ROOT?.trim() || appRoot;
const wikiDir = path.join(knowledgeRoot, "wiki");
const outputDir = path.join(appRoot, ".system", "experiments");

function parseCliArgs(argv) {
  const idsArg = argv.find((item) => item.startsWith("--ids="));
  const limitArg = argv.find((item) => item.startsWith("--limit="));
  const ids = idsArg
    ? idsArg
        .slice("--ids=".length)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
  const limit = limitArg ? Number(limitArg.slice("--limit=".length)) : null;
  return { ids, limit: Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : null };
}

function selectQuestions(argv) {
  const { ids, limit } = parseCliArgs(argv);

  let selected = wikiBenchmarkQuestions;
  if (ids.length) {
    const idSet = new Set(ids);
    selected = wikiBenchmarkQuestions.filter((item) => idSet.has(item.id));
  }

  if (limit) {
    selected = selected.slice(0, limit);
  }

  return selected;
}

const questions = selectQuestions(process.argv.slice(2));

const stopwords = new Set([
  "the",
  "and",
  "for",
  "that",
  "with",
  "this",
  "from",
  "into",
  "what",
  "when",
  "where",
  "which",
  "should",
  "would",
  "about",
  "there",
  "their",
  "them",
  "they",
  "then",
  "than",
  "have",
  "has",
  "had",
  "been",
  "being",
  "are",
  "was",
  "were",
  "but",
  "not",
  "yet",
  "can",
  "could",
  "our",
  "out",
  "use",
  "using",
  "only",
  "why",
  "how",
  "who",
  "its",
  "it",
  "a",
  "an",
  "of",
  "to",
  "in",
  "on",
  "or",
  "by",
  "as",
  "is",
  "be"
]);

function tokenize(text) {
  return (text.toLowerCase().match(/[a-z0-9][a-z0-9_-]+/g) ?? []).filter(
    (token) => token.length > 2 && !stopwords.has(token)
  );
}

function stripFrontmatter(markdown) {
  return markdown.replace(/^---\n[\s\S]*?\n---\n/, "");
}

function splitIntoChunks(relPath, markdown) {
  const body = stripFrontmatter(markdown).trim();
  const topHeadingMatch = body.match(/^#\s+(.+)$/m);
  const pageTitle = topHeadingMatch?.[1]?.trim() ?? relPath;
  const sections = body.split(/\n(?=##\s+)/g);

  if (sections.length <= 1) {
    return [
      {
        id: `${relPath}::full`,
        source: `wiki/${relPath}`,
        title: pageTitle,
        text: body
      }
    ];
  }

  return sections.map((section, index) => {
    const headingMatch = section.match(/^##\s+(.+)$/m);
    const sectionTitle = headingMatch?.[1]?.trim() ?? `section-${index + 1}`;
    return {
      id: `${relPath}::${sectionTitle}`,
      source: `wiki/${relPath}`,
      title: `${pageTitle} / ${sectionTitle}`,
      text: section.trim()
    };
  });
}

async function loadChunks() {
  const files = await walkMarkdownFiles(wikiDir);
  const chunks = [];

  for (const file of files) {
    if (file.endsWith("README.md")) {
      continue;
    }

    const markdown = await fs.readFile(file, "utf8");
    const relPath = path.relative(wikiDir, file).split(path.sep).join("/");
    chunks.push(...splitIntoChunks(relPath, markdown));
  }

  return chunks;
}

async function walkMarkdownFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const all = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        return await walkMarkdownFiles(fullPath);
      }
      return entry.isFile() && entry.name.endsWith(".md") ? [fullPath] : [];
    })
  );
  return all.flat().sort();
}

function buildRetriever(chunks) {
  const docs = chunks.map((chunk) => {
    const tokens = tokenize(`${chunk.title}\n${chunk.text}`);
    const tf = new Map();
    for (const token of tokens) {
      tf.set(token, (tf.get(token) ?? 0) + 1);
    }
    return {
      ...chunk,
      tokens,
      tf,
      length: tokens.length
    };
  });

  const df = new Map();
  for (const doc of docs) {
    for (const token of new Set(doc.tokens)) {
      df.set(token, (df.get(token) ?? 0) + 1);
    }
  }

  const avgDocLength =
    docs.reduce((sum, doc) => sum + doc.length, 0) / Math.max(1, docs.length);

  function retrieve(query, topK = 4) {
    const queryTerms = tokenize(query);
    const N = docs.length;
    const scored = docs.map((doc) => {
      let score = 0;
      for (const term of queryTerms) {
        const termFrequency = doc.tf.get(term) ?? 0;
        if (!termFrequency) {
          continue;
        }

        const docFreq = df.get(term) ?? 0;
        const idf = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5));
        const k1 = 1.2;
        const b = 0.75;
        const norm = termFrequency + k1 * (1 - b + (b * doc.length) / avgDocLength);
        score += idf * ((termFrequency * (k1 + 1)) / norm);
      }

      if (doc.title.toLowerCase().includes("overview") && query.toLowerCase().includes("scope")) {
        score += 0.4;
      }

      return { ...doc, score };
    });

    return scored
      .filter((doc) => doc.score > 0)
      .sort((left, right) => right.score - left.score)
      .slice(0, topK);
  }

  return { retrieve };
}

function currentModePrompt(question) {
  return [
    "You are part of an experiment comparing two knowledge-access modes.",
    "Answer the question using only the wiki in the current working directory.",
    "Read wiki/index.md first, then only the additional wiki pages needed.",
    "Do not modify any files.",
    "Do not use web search or outside knowledge.",
    "If the wiki does not support a claim, say so explicitly.",
    "Keep the answer under 180 words.",
    "End with a single line starting with `Citations:` and list the wiki-relative paths you actually used.",
    `Question: ${question}`
  ].join("\n\n");
}

function ragPrompt(question, retrieved) {
  const context = retrieved
    .map(
      (chunk, index) =>
        `[[Chunk ${index + 1}]]\nSource: ${chunk.source}\nTitle: ${chunk.title}\nContent:\n${chunk.text}`
    )
    .join("\n\n");

  return [
    "You are part of an experiment comparing two knowledge-access modes.",
    "Answer the question using only the retrieved wiki context below.",
    "Do not use outside knowledge or infer facts not supported by the retrieved context.",
    "If the retrieved context is insufficient, say so explicitly.",
    "Keep the answer under 180 words.",
    "End with a single line starting with `Citations:` and list the source paths from the retrieved context that support your answer.",
    `Question: ${question}`,
    `Retrieved wiki context:\n\n${context}`
  ].join("\n\n");
}

function judgePrompt(task, answer) {
  return [
    "You are grading a candidate answer against a wiki-grounded reference answer.",
    "Be strict and literal. Reward accuracy and completeness. Penalize unsupported additions, overclaiming, and missing key caveats.",
    "Score dimensions:",
    "- factual_accuracy: 0 to 4",
    "- completeness: 0 to 4",
    "- grounding: 0 to 2",
    "Total must equal the sum of those three dimensions.",
    `Question:\n${task.question}`,
    `Reference answer:\n${task.referenceAnswer}`,
    `Required key points:\n- ${task.keyPoints.join("\n- ")}`,
    `Candidate answer:\n${answer}`
  ].join("\n\n");
}

function judgeSchema() {
  return {
    type: "object",
    additionalProperties: false,
    properties: {
      factual_accuracy: { type: "integer", minimum: 0, maximum: 4 },
      completeness: { type: "integer", minimum: 0, maximum: 4 },
      grounding: { type: "integer", minimum: 0, maximum: 2 },
      total: { type: "integer", minimum: 0, maximum: 10 },
      verdict: { type: "string" },
      strengths: {
        type: "array",
        items: { type: "string" }
      },
      weaknesses: {
        type: "array",
        items: { type: "string" }
      }
    },
    required: [
      "factual_accuracy",
      "completeness",
      "grounding",
      "total",
      "verdict",
      "strengths",
      "weaknesses"
    ]
  };
}

async function runCodex({ prompt, cwd, outputSchemaPath }) {
  const args = [
    "exec",
    "--json",
    "--ephemeral",
    "--skip-git-repo-check",
    "--sandbox",
    "read-only",
    "-C",
    cwd
  ];

  if (outputSchemaPath) {
    args.push("--output-schema", outputSchemaPath);
  }

  args.push("-");

  const child = spawn("codex", args, {
    cwd,
    stdio: ["pipe", "pipe", "pipe"],
    env: process.env
  });

  let stdout = "";
  let stderr = "";

  child.stdout.on("data", (chunk) => {
    stdout += String(chunk);
  });

  child.stderr.on("data", (chunk) => {
    stderr += String(chunk);
  });

  child.stdin.write(prompt);
  child.stdin.end();

  const exitCode = await new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", resolve);
  });

  if (exitCode !== 0) {
    throw new Error(`codex exec failed with code ${exitCode}\n${stderr || stdout}`.trim());
  }

  const lines = stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  let answer = "";
  let usage = null;

  for (const line of lines) {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }

    if (event.type === "item.completed" && event.item?.type === "agent_message") {
      answer = event.item.text ?? answer;
    }

    if (event.type === "turn.completed") {
      usage = event.usage ?? usage;
    }
  }

  return { answer, usage, rawEvents: lines };
}

function summarizeUsage(usage) {
  if (!usage) {
    return {
      input_tokens: null,
      cached_input_tokens: null,
      output_tokens: null,
      total_tokens: null,
      effective_tokens: null
    };
  }

  const input = usage.input_tokens ?? 0;
  const cached = usage.cached_input_tokens ?? 0;
  const output = usage.output_tokens ?? 0;

  return {
    input_tokens: input,
    cached_input_tokens: cached,
    output_tokens: output,
    total_tokens: input + output,
    effective_tokens: input - cached + output
  };
}

async function main() {
  await fs.mkdir(outputDir, { recursive: true });

  const chunks = await loadChunks();
  const retriever = buildRetriever(chunks);

  const schemaPath = path.join(os.tmpdir(), `mode-vs-rag-judge-schema-${Date.now()}.json`);
  await fs.writeFile(schemaPath, JSON.stringify(judgeSchema(), null, 2));

  const results = [];

  for (const task of questions) {
    const ragChunks = retriever.retrieve(task.question, 4);

    const currentRun = await runCodex({
      prompt: currentModePrompt(task.question),
      cwd: knowledgeRoot
    });

    const ragRun = await runCodex({
      prompt: ragPrompt(task.question, ragChunks),
      cwd: os.tmpdir()
    });

    const currentJudged = await runCodex({
      prompt: judgePrompt(task, currentRun.answer),
      cwd: os.tmpdir(),
      outputSchemaPath: schemaPath
    });

    const ragJudged = await runCodex({
      prompt: judgePrompt(task, ragRun.answer),
      cwd: os.tmpdir(),
      outputSchemaPath: schemaPath
    });

    results.push({
      id: task.id,
      question: task.question,
      referenceAnswer: task.referenceAnswer,
      keyPoints: task.keyPoints,
      ragChunks: ragChunks.map((chunk) => ({
        source: chunk.source,
        title: chunk.title,
        score: Number(chunk.score.toFixed(4))
      })),
      current_mode: {
        answer: currentRun.answer,
        usage: summarizeUsage(currentRun.usage),
        judge: JSON.parse(currentJudged.answer)
      },
      rag_mode: {
        answer: ragRun.answer,
        usage: summarizeUsage(ragRun.usage),
        judge: JSON.parse(ragJudged.answer)
      }
    });
  }

  const aggregates = aggregateResults(results);
  const report = {
    generated_at: new Date().toISOString(),
    answer_model: "gpt-5.4",
    judge_model: "gpt-5.4",
    corpus_root: knowledgeRoot,
    notes: [
      "Current mode uses Codex to read the wiki files directly from disk.",
      "RAG mode uses local sparse retrieval over wiki chunks and passes only top retrieved chunks to Codex.",
      "Accuracy scores come from a strict LLM-as-judge rubric; judge token usage is excluded from the generation token comparison."
    ],
    aggregates,
    results
  };

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const jsonPath = path.join(outputDir, `${timestamp}_current-vs-rag.json`);
  const mdPath = path.join(outputDir, `${timestamp}_current-vs-rag.md`);

  await fs.writeFile(jsonPath, JSON.stringify(report, null, 2));
  await fs.writeFile(mdPath, renderMarkdownReport(report));

  console.log(JSON.stringify({ jsonPath, mdPath, aggregates }, null, 2));
}

function aggregateResults(results) {
  const empty = {
    avg_total_score: 0,
    avg_input_tokens: 0,
    avg_output_tokens: 0,
    avg_total_tokens: 0,
    avg_effective_tokens: 0
  };

  const current = structuredClone(empty);
  const rag = structuredClone(empty);

  for (const row of results) {
    current.avg_total_score += row.current_mode.judge.total;
    current.avg_input_tokens += row.current_mode.usage.input_tokens ?? 0;
    current.avg_output_tokens += row.current_mode.usage.output_tokens ?? 0;
    current.avg_total_tokens += row.current_mode.usage.total_tokens ?? 0;
    current.avg_effective_tokens += row.current_mode.usage.effective_tokens ?? 0;

    rag.avg_total_score += row.rag_mode.judge.total;
    rag.avg_input_tokens += row.rag_mode.usage.input_tokens ?? 0;
    rag.avg_output_tokens += row.rag_mode.usage.output_tokens ?? 0;
    rag.avg_total_tokens += row.rag_mode.usage.total_tokens ?? 0;
    rag.avg_effective_tokens += row.rag_mode.usage.effective_tokens ?? 0;
  }

  const count = Math.max(1, results.length);
  for (const bucket of [current, rag]) {
    for (const key of Object.keys(bucket)) {
      bucket[key] = Number((bucket[key] / count).toFixed(2));
    }
  }

  return {
    question_count: results.length,
    current_mode: current,
    rag_mode: rag,
    deltas: {
      score_gap_rag_minus_current: Number((rag.avg_total_score - current.avg_total_score).toFixed(2)),
      effective_token_gap_rag_minus_current: Number(
        (rag.avg_effective_tokens - current.avg_effective_tokens).toFixed(2)
      ),
      total_token_gap_rag_minus_current: Number((rag.avg_total_tokens - current.avg_total_tokens).toFixed(2))
    }
  };
}

function renderMarkdownReport(report) {
  const lines = [];
  lines.push("# Current Mode vs RAG Experiment");
  lines.push("");
  lines.push(`Generated: ${report.generated_at}`);
  lines.push(`Knowledge base: \`${report.corpus_root}\``);
  lines.push("");
  lines.push("## Aggregate Results");
  lines.push("");
  lines.push("| Mode | Avg score (0-10) | Avg input | Avg output | Avg total | Avg effective |");
  lines.push("| --- | ---: | ---: | ---: | ---: | ---: |");
  lines.push(
    `| Current mode | ${report.aggregates.current_mode.avg_total_score} | ${report.aggregates.current_mode.avg_input_tokens} | ${report.aggregates.current_mode.avg_output_tokens} | ${report.aggregates.current_mode.avg_total_tokens} | ${report.aggregates.current_mode.avg_effective_tokens} |`
  );
  lines.push(
    `| RAG mode | ${report.aggregates.rag_mode.avg_total_score} | ${report.aggregates.rag_mode.avg_input_tokens} | ${report.aggregates.rag_mode.avg_output_tokens} | ${report.aggregates.rag_mode.avg_total_tokens} | ${report.aggregates.rag_mode.avg_effective_tokens} |`
  );
  lines.push("");

  for (const row of report.results) {
    lines.push(`## ${row.id}`);
    lines.push("");
    lines.push(`**Question**: ${row.question}`);
    lines.push("");
    lines.push("**Retrieved chunks for RAG**:");
    for (const chunk of row.ragChunks) {
      lines.push(`- \`${chunk.source}\` | ${chunk.title} | score ${chunk.score}`);
    }
    lines.push("");
    lines.push(`**Current mode score**: ${row.current_mode.judge.total}/10`);
    lines.push(`**RAG mode score**: ${row.rag_mode.judge.total}/10`);
    lines.push("");
    lines.push("**Current mode answer**:");
    lines.push("");
    lines.push(row.current_mode.answer);
    lines.push("");
    lines.push("**RAG mode answer**:");
    lines.push("");
    lines.push(row.rag_mode.answer);
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

#!/usr/bin/env node

import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { benchmarkQuestionById } from "./wiki-benchmark.mjs";

const appRoot = process.cwd();
const knowledgeRoot = process.env.KNOWLEDGE_REPO_ROOT?.trim() || appRoot;
const wikiDir = path.join(knowledgeRoot, "wiki");
const outputDir = path.join(appRoot, ".system", "experiments");

const questions = ["q01_reframe_product", "q09_provisional_strategy"]
  .map((id) => benchmarkQuestionById(id))
  .filter(Boolean);

const stopwords = new Set([
  "the","and","for","that","with","this","from","into","what","when","where","which","should","would","about","there","their","them","they","then","than","have","has","had","been","being","are","was","were","but","not","yet","can","could","our","out","use","using","only","why","how","who","its","it","a","an","of","to","in","on","or","by","as","is","be"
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
  const pageTitle = body.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? relPath;
  const sections = body.split(/\n(?=##\s+)/g);
  return sections.map((section, index) => ({
    id: `${relPath}::${index + 1}`,
    source: `wiki/${relPath}`,
    title: `${pageTitle}${index ? ` / ${section.match(/^##\s+(.+)$/m)?.[1]?.trim() ?? `section-${index + 1}`}` : ""}`,
    text: section.trim()
  }));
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

function buildRetriever(chunks) {
  const docs = chunks.map((chunk) => {
    const tokens = tokenize(`${chunk.title}\n${chunk.text}`);
    const tf = new Map();
    for (const token of tokens) {
      tf.set(token, (tf.get(token) ?? 0) + 1);
    }
    return { ...chunk, tokens, tf, length: tokens.length };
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
    return docs
      .map((doc) => {
        let score = 0;
        for (const term of queryTerms) {
          const termFrequency = doc.tf.get(term) ?? 0;
          if (!termFrequency) continue;
          const docFreq = df.get(term) ?? 0;
          const idf = Math.log(1 + (N - docFreq + 0.5) / (docFreq + 0.5));
          const k1 = 1.2;
          const b = 0.75;
          const norm = termFrequency + k1 * (1 - b + (b * doc.length) / avgDocLength);
          score += idf * ((termFrequency * (k1 + 1)) / norm);
        }
        return { ...doc, score };
      })
      .filter((doc) => doc.score > 0)
      .sort((left, right) => right.score - left.score)
      .slice(0, topK);
  }

  return { retrieve };
}

function currentModePrompt(question) {
  return [
    "Answer the question using only the wiki in the current working directory.",
    "Read wiki/index.md first, then only the additional wiki pages needed.",
    "Do not modify files.",
    "Do not use outside knowledge.",
    "Keep the answer under 180 words.",
    "End with a `Citations:` line listing the wiki-relative paths you actually used.",
    `Question: ${question}`
  ].join("\n\n");
}

function ragPrompt(question, retrieved) {
  return [
    "Answer the question using only the retrieved wiki context below.",
    "Do not use outside knowledge.",
    "If the context is insufficient, say so explicitly.",
    "Keep the answer under 180 words.",
    "End with a `Citations:` line listing the provided source paths you used.",
    `Question: ${question}`,
    "Retrieved context:",
    ...retrieved.map(
      (chunk, index) =>
        `[[Chunk ${index + 1}]]\nSource: ${chunk.source}\nTitle: ${chunk.title}\n${chunk.text}`
    )
  ].join("\n\n");
}

async function runCodex({ prompt, cwd }) {
  const args = [
    "exec",
    "--json",
    "--ephemeral",
    "--skip-git-repo-check",
    "--sandbox",
    "read-only",
    "-c",
    'model_reasoning_effort="medium"',
    "-C",
    cwd,
    "-"
  ];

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

  const lines = stdout.split("\n").map((line) => line.trim()).filter(Boolean);
  let answer = "";
  let usage = null;

  for (const line of lines) {
    try {
      const event = JSON.parse(line);
      if (event.type === "item.completed" && event.item?.type === "agent_message") {
        answer = event.item.text ?? answer;
      }
      if (event.type === "turn.completed") {
        usage = event.usage ?? usage;
      }
    } catch {
      continue;
    }
  }

  return { answer, usage };
}

function summarizeUsage(usage) {
  const input = usage?.input_tokens ?? 0;
  const cached = usage?.cached_input_tokens ?? 0;
  const output = usage?.output_tokens ?? 0;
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
  const results = [];

  for (const task of questions) {
    const ragChunks = retriever.retrieve(task.question, 4);
    const current = await runCodex({ prompt: currentModePrompt(task.question), cwd: knowledgeRoot });
    const rag = await runCodex({ prompt: ragPrompt(task.question, ragChunks), cwd: os.tmpdir() });

    results.push({
      id: task.id,
      question: task.question,
      rag_chunks: ragChunks.map((chunk) => ({
        source: chunk.source,
        title: chunk.title,
        score: Number(chunk.score.toFixed(4))
      })),
      current_mode: {
        answer: current.answer,
        usage: summarizeUsage(current.usage)
      },
      rag_mode: {
        answer: rag.answer,
        usage: summarizeUsage(rag.usage)
      }
    });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outputPath = path.join(outputDir, `${timestamp}_pilot-current-vs-rag.json`);
  await fs.writeFile(outputPath, JSON.stringify({ generated_at: new Date().toISOString(), results }, null, 2));
  console.log(outputPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

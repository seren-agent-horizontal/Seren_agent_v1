import { promises as fs } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { rawSourcesDir, wikiDir } from "@/lib/config";
import { getCompletedIngestSourceFiles, listJobs } from "@/lib/jobs";
import { listMarkdownFiles, readTextIfExists } from "@/lib/fs-utils";
import { WikiDataset, WikiGraph, WikiPageRecord, WikiSummary } from "@/lib/types";

async function countPages(relativeDir: string) {
  const absoluteDir = path.join(wikiDir, relativeDir);
  const files = await listMarkdownFiles(absoluteDir);
  return files.filter((file: string) => !file.endsWith("README.md")).length;
}

async function getOverviewTheme() {
  const text = await fs.readFile(path.join(wikiDir, "overview.md"), "utf8");
  const themeMatch = text.match(/## Theme\s+([\s\S]*?)\n## /);
  return themeMatch?.[1]?.trim() ?? "Not set";
}

async function getRecentLogHeadings() {
  const text = await fs.readFile(path.join(wikiDir, "log.md"), "utf8");
  return text
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .slice(-6)
    .reverse();
}

async function getCompletedSourceSummaryFiles() {
  const sourceFiles = await listMarkdownFiles(path.join(wikiDir, "sources"));
  const summaries = new Map<string, string>();

  for (const file of sourceFiles) {
    const text = await fs.readFile(file, "utf8");
    const parsed = matter(text);
    const frontmatterFiles = Array.isArray(parsed.data.source_files) ? parsed.data.source_files : [];
    for (const sourceFile of frontmatterFiles) {
      if (typeof sourceFile === "string") {
        summaries.set(sourceFile, toPosix(path.relative(wikiDir, file)));
      }
    }
  }

  return summaries;
}

async function getPendingSources() {
  const completedJobs = await getCompletedIngestSourceFiles();
  const entries = await fs.readdir(rawSourcesDir, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isFile() && entry.name !== "README.md")
    .map((entry) => `raw/sources/${entry.name}`)
    .filter((relativePath) => !completedJobs.has(relativePath))
    .sort();
}

export async function getWikiSummary(): Promise<WikiSummary> {
  return {
    counts: {
      sources: await countPages("sources"),
      concepts: await countPages("concepts"),
      entities: await countPages("entities"),
      syntheses: await countPages("syntheses")
    },
    overviewTheme: await getOverviewTheme(),
    recentLogHeadings: await getRecentLogHeadings(),
    pendingSources: await getPendingSources(),
    recentJobs: await listJobs(8)
  };
}

export async function getIndexMarkdown() {
  return await readTextIfExists(path.join(wikiDir, "index.md"));
}

function toPosix(value: string) {
  return value.split(path.sep).join(path.posix.sep);
}

function stripMdExtension(value: string) {
  return value.endsWith(".md") ? value.slice(0, -3) : value;
}

function toHref(wikiPath: string) {
  return `/wiki/${stripMdExtension(wikiPath)}`;
}

function normalizeRelatedPath(fromWikiPath: string, target: string) {
  const baseDir = path.posix.dirname(fromWikiPath);
  return path.posix.normalize(path.posix.join(baseDir, target));
}

function getExcerpt(content: string) {
  const lines = content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("- ["));

  return lines[0] ?? "No summary yet.";
}

export async function getWikiPages(): Promise<WikiPageRecord[]> {
  const files = await listMarkdownFiles(wikiDir);
  const pages: WikiPageRecord[] = [];

  for (const file of files) {
    if (file.endsWith("README.md")) {
      continue;
    }

    const raw = await fs.readFile(file, "utf8");
    const parsed = matter(raw);
    const wikiPath = toPosix(path.relative(wikiDir, file));
    const title =
      typeof parsed.data.title === "string" && parsed.data.title.trim()
        ? parsed.data.title.trim()
        : stripMdExtension(path.basename(wikiPath));
    const relatedPages = Array.isArray(parsed.data.related_pages)
      ? parsed.data.related_pages
          .filter((item): item is string => typeof item === "string")
          .map((item) => normalizeRelatedPath(wikiPath, item))
      : [];

    pages.push({
      id: wikiPath,
      title,
      type:
        parsed.data.type === "source" ||
        parsed.data.type === "concept" ||
        parsed.data.type === "entity" ||
        parsed.data.type === "synthesis" ||
        parsed.data.type === "maintenance"
          ? parsed.data.type
          : "unknown",
      repoPath: `wiki/${wikiPath}`,
      wikiPath,
      href: toHref(wikiPath),
      slug: stripMdExtension(wikiPath).split("/"),
      updated: typeof parsed.data.updated === "string" ? parsed.data.updated : "",
      tags: Array.isArray(parsed.data.tags)
        ? parsed.data.tags.filter((item): item is string => typeof item === "string")
        : [],
      relatedPages,
      excerpt: getExcerpt(parsed.content),
      body: parsed.content.trim()
    });
  }

  pages.sort((a, b) => a.wikiPath.localeCompare(b.wikiPath));
  return pages;
}

export async function getWikiGraph(): Promise<WikiGraph> {
  const pages = await getWikiPages();
  const pageIds = new Set(pages.map((page) => page.id));

  const edges = pages.flatMap((page) =>
    page.relatedPages
      .filter((target) => pageIds.has(target))
      .map((target) => ({
        id: `${page.id}->${target}`,
        source: page.id,
        target
      }))
  );

  return {
    nodes: pages.map((page) => ({
      id: page.id,
      label: page.title,
      type: page.type,
      href: page.href,
      excerpt: page.excerpt,
      updated: page.updated
    })),
    edges
  };
}

export async function getWikiPageBySlug(slug: string[]) {
  const wikiPath = `${slug.join("/")}.md`;
  const pages = await getWikiPages();
  return pages.find((page) => page.wikiPath === wikiPath) ?? null;
}

export async function getWikiDataset(): Promise<WikiDataset> {
  const [pages, recentJobs, pendingSources] = await Promise.all([getWikiPages(), listJobs(8), getPendingSources()]);
  const graph: WikiGraph = {
    nodes: pages.map((page) => ({
      id: page.id,
      label: page.title,
      type: page.type,
      href: page.href,
      excerpt: page.excerpt,
      updated: page.updated
    })),
    edges: pages.flatMap((page) =>
      page.relatedPages
        .filter((target) => pages.some((candidate) => candidate.id === target))
        .map((target) => ({
          id: `${page.id}->${target}`,
          source: page.id,
          target
        }))
    )
  };

  const counts = pages.reduce(
    (acc, page) => {
      if (page.type === "source") acc.sources += 1;
      if (page.type === "concept") acc.concepts += 1;
      if (page.type === "entity") acc.entities += 1;
      if (page.type === "synthesis") acc.syntheses += 1;
      return acc;
    },
    { sources: 0, concepts: 0, entities: 0, syntheses: 0 }
  );

  const overviewPage = pages.find((page) => page.wikiPath === "overview.md");
  const logPage = pages.find((page) => page.wikiPath === "log.md");
  const recentLogHeadings = logPage
    ? logPage.body
        .split("\n")
        .filter((line) => line.startsWith("## "))
        .slice(-6)
        .reverse()
    : [];

  return {
    pages,
    graph,
    summary: {
      counts,
      overviewTheme: overviewPage ? getOverviewThemeFromBody(overviewPage.body) : "Not set",
      recentLogHeadings,
      pendingSources,
      recentJobs
    }
  };
}

function getOverviewThemeFromBody(body: string) {
  const themeMatch = body.match(/## Theme\s+([\s\S]*?)\n## /);
  return themeMatch?.[1]?.trim() ?? "Not set";
}

export async function findSourceSummaryForSourceFile(sourceFile: string) {
  const summaries = await getCompletedSourceSummaryFiles();
  return summaries.get(sourceFile) ?? null;
}

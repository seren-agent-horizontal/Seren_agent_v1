import { promises as fs } from "node:fs";
import path from "node:path";
import type { PageStore } from "../contracts.js";
import { slugify } from "../../../shared/src/ids.js";

async function fileExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function listMarkdownFiles(root: string): Promise<string[]> {
  if (!(await fileExists(root))) {
    return [];
  }
  const entries = await fs.readdir(root, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async entry => {
      const fullPath = path.join(root, entry.name);
      if (entry.isDirectory()) {
        return listMarkdownFiles(fullPath);
      }
      if (entry.isFile() && entry.name.endsWith(".md")) {
        return [fullPath];
      }
      return [];
    }),
  );
  return nested.flat().sort((a, b) => a.localeCompare(b));
}

export class FilesystemPageStore implements PageStore {
  constructor(private readonly wikiRoot: string) {}

  async getPage(pageId: string): Promise<{ pageId: string; content: string } | null> {
    const fullPath = path.join(this.wikiRoot, pageId);
    if (!(await fileExists(fullPath))) {
      return null;
    }
    return {
      pageId,
      content: await fs.readFile(fullPath, "utf8"),
    };
  }

  async listPages(): Promise<Array<{ pageId: string; content: string }>> {
    const files = await listMarkdownFiles(this.wikiRoot);
    return Promise.all(
      files.map(async file => ({
        pageId: path.relative(this.wikiRoot, file).split(path.sep).join(path.posix.sep),
        content: await fs.readFile(file, "utf8"),
      })),
    );
  }

  async saveSynthesis(input: {
    title: string;
    content: string;
    tags?: string[];
    relatedPages?: string[];
  }): Promise<{ wikiPath: string; repoPath: string }> {
    const synthRoot = path.join(this.wikiRoot, "engineering-assets", "syntheses");
    await fs.mkdir(synthRoot, { recursive: true });
    const fileName = `${new Date().toISOString().slice(0, 10)}_${slugify(input.title)}.md`;
    const fullPath = path.join(synthRoot, fileName);
    const frontmatter = renderFrontmatter({
      title: input.title,
      type: "synthesis",
      updated: new Date().toISOString(),
      tags: input.tags,
      related_pages: input.relatedPages,
    });
    const markdown = `---\n${frontmatter}\n---\n\n${input.content.trim()}\n`;
    await fs.writeFile(fullPath, markdown, "utf8");
    const wikiPath = path.posix.join("engineering-assets", "syntheses", fileName);
    return { wikiPath, repoPath: `wiki/${wikiPath}` };
  }
}

function renderFrontmatter(data: Record<string, unknown>): string {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (Array.isArray(value)) {
      if (value.length === 0) {
        continue;
      }
      lines.push(`${key}:`);
      for (const item of value) {
        lines.push(`  - "${String(item).replace(/"/g, '\\"')}"`);
      }
      continue;
    }
    lines.push(`${key}: "${String(value).replace(/"/g, '\\"')}"`);
  }
  return lines.join("\n");
}

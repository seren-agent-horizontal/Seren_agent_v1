import type { RawWikiDocument } from "./ingest.js";
import type { PageStore } from "../../storage/src/contracts.js";

export class WikiSourceReader {
  constructor(private readonly pageStore: PageStore) {}

  async listDocuments(): Promise<RawWikiDocument[]> {
    const pages = this.pageStore.listPages ? await this.pageStore.listPages() : [];
    return pages.map(page => {
      const frontmatter = this.extractFrontmatter(page.content);
      const title = this.extractTitle(page.content) ?? page.pageId.replace(/\.md$/, "");
      return {
        docId: page.pageId.replace(/\.md$/, ""),
        pageId: page.pageId,
        title,
        source: "wiki",
        version: "v1",
        markdown: this.stripFrontmatter(page.content),
        docType: frontmatter.type,
        tags: frontmatter.tags,
        relatedPages: frontmatter.relatedPages,
      };
    });
  }

  private extractFrontmatter(content: string): {
    type?: string;
    tags?: string[];
    relatedPages?: string[];
  } {
    const match = content.match(/^---\n([\s\S]*?)\n---/);
    if (!match?.[1]) {
      return {};
    }

    const block = match[1];
    const type = block.match(/^type:\s*["']?(.+?)["']?\s*$/m)?.[1]?.trim();
    const tagsRaw = block.match(/^tags:\s*\[(.*?)\]\s*$/m)?.[1];
    const tags = tagsRaw
      ? tagsRaw
          .split(",")
          .map(value => value.trim().replace(/^["']|["']$/g, ""))
          .filter(Boolean)
      : undefined;

    const relatedPagesBlock = block.match(/^related_pages:\s*\n((?:\s*-\s+.+\n?)*)/m)?.[1];
    const relatedPages = relatedPagesBlock
      ? relatedPagesBlock
          .split("\n")
          .map(line => line.replace(/^\s*-\s+/, "").trim())
          .filter(Boolean)
      : undefined;

    return { type, tags, relatedPages };
  }

  private stripFrontmatter(content: string): string {
    return content.replace(/^---\n[\s\S]*?\n---\n?/, "").trim();
  }

  private extractTitle(content: string): string | null {
    const frontmatterMatch = content.match(/title:\s*["']?(.+?)["']?\s*$/m);
    if (frontmatterMatch?.[1]) {
      return frontmatterMatch[1].trim();
    }
    const headingMatch = content.match(/^#\s+(.+)$/m);
    return headingMatch?.[1]?.trim() ?? null;
  }
}

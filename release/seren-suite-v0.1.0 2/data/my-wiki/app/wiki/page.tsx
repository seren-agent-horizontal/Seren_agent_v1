import Link from "next/link";
import { KnowledgeNetwork } from "@/components/knowledge-network";
import { WikiContent } from "@/components/wiki-content";
import { getWikiDataset } from "@/lib/wiki";

export const dynamic = "force-dynamic";

export default async function WikiExplorerPage() {
  const { pages, graph } = await getWikiDataset();
  const indexPage = pages.find((page) => page.wikiPath === "index.md") ?? null;

  return (
    <main className="page-shell page-shell-apple">
      <section className="apple-hero apple-hero-left">
        <p className="apple-kicker">Knowledge explorer</p>
        <h1 className="apple-title apple-title-wide">Move through the trade knowledge network.</h1>
        <p className="apple-subtitle apple-subtitle-left">
          Browse wiki pages visually, drag nodes to reshape the map, and jump directly into the page
          that holds the detail.
        </p>
        <div className="apple-hero-actions apple-hero-actions-left">
          <Link className="apple-button apple-button-primary" href="/">
            Back to workspace
          </Link>
          <Link className="apple-button apple-button-secondary" href="/wiki/overview">
            Open overview
          </Link>
        </div>
      </section>

      <section className="apple-card">
        <p className="apple-section-kicker">Interactive graph</p>
        <h2 className="apple-section-title">Knowledge network</h2>
        <KnowledgeNetwork graph={graph} pages={pages} />
      </section>

      {indexPage ? (
        <section className="apple-card">
          <p className="apple-section-kicker">Entry page</p>
          <h2 className="apple-section-title">{indexPage.title}</h2>
          <WikiContent page={indexPage} pages={pages} />
        </section>
      ) : null}
    </main>
  );
}

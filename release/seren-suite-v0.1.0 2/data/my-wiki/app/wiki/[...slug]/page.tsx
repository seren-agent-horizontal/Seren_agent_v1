import Link from "next/link";
import { notFound } from "next/navigation";
import { KnowledgeNetwork } from "@/components/knowledge-network";
import { WikiContent } from "@/components/wiki-content";
import { getWikiDataset } from "@/lib/wiki";

export const dynamic = "force-dynamic";

export default async function WikiPage({
  params
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const { pages, graph } = await getWikiDataset();
  const page = pages.find((candidate) => candidate.wikiPath === `${slug.join("/")}.md`) ?? null;

  if (!page) {
    notFound();
  }

  return (
    <main className="page-shell page-shell-apple">
      <section className="apple-overview-card page-header-card">
        <div>
          <p className="apple-section-kicker">{page.type}</p>
          <h1 className="apple-section-title">{page.title}</h1>
          <p className="apple-copy">{page.excerpt}</p>
        </div>
        <div className="page-header-actions">
          <Link className="apple-button apple-button-secondary" href="/">
            Workspace
          </Link>
          <Link className="apple-button apple-button-primary" href="/wiki">
            Open network
          </Link>
        </div>
      </section>

      <section className="wiki-page-grid">
        <article className="apple-card">
          <p className="apple-section-kicker">Page content</p>
          <WikiContent page={page} pages={pages} />
        </article>

        <aside className="apple-card">
          <p className="apple-section-kicker">Graph context</p>
          <KnowledgeNetwork graph={graph} pages={pages} initialSelectedId={page.id} />
        </aside>
      </section>
    </main>
  );
}

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { WikiPageRecord } from "@/lib/types";

export function WikiContent({ page, pages }: { page: WikiPageRecord; pages: WikiPageRecord[] }) {
  return (
    <div className="wiki-content">
      <section className="wiki-section markdown-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{page.body}</ReactMarkdown>
      </section>

      <section className="wiki-section">
        <h2>Related Pages</h2>
        <div className="apple-chip-list">
          {page.relatedPages.length ? (
            page.relatedPages.map((item) => {
              const related = pages.find((candidate) => candidate.wikiPath === item);
              if (!related) {
                return null;
              }

              return (
                <a className="apple-chip" href={related.href} key={item}>
                  {related.title}
                </a>
              );
            })
          ) : (
            <span className="apple-chip">No related pages listed</span>
          )}
        </div>
      </section>
    </div>
  );
}

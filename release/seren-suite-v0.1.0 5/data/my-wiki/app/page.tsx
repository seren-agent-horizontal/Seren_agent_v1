import { Dashboard } from "@/components/dashboard";
import { getWikiDataset } from "@/lib/wiki";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { summary, graph, pages } = await getWikiDataset();
  return <Dashboard initialSummary={summary} graph={graph} pages={pages} />;
}

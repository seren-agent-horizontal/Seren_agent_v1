// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Seren Knowledge Bridge
 *
 * Preserves Seren's existing knowledge retrieval and ingestion pipeline while
 * the surrounding CLI/agent shell is replaced by the vendored framework.
 */

export type SerenKnowledgeHit = {
  title: string
  path: string
  excerpt: string
  score?: number
}

export type SerenKnowledgeQueryResult = {
  query: string
  knowledge_root: string
  knowledge_root_exists: boolean
  document_count: number
  hits: SerenKnowledgeHit[]
}

const DEFAULT_BASE_URL =
  process.env.SEREN_ORCHESTRATOR_URL ||
  process.env.TEACHER_AGENT_BASE_URL ||
  'http://127.0.0.1:8000'

export async function querySerenKnowledge(
  query: string,
  baseUrl: string = DEFAULT_BASE_URL,
): Promise<SerenKnowledgeQueryResult> {
  const response = await fetch(`${baseUrl}/api/knowledge/query`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  if (!response.ok) {
    throw new Error(`Seren knowledge query failed: ${response.status} ${response.statusText}`)
  }
  return response.json() as Promise<SerenKnowledgeQueryResult>
}

export async function saveSerenKnowledgeEntry(
  title: string,
  content: string,
  baseUrl: string = DEFAULT_BASE_URL,
): Promise<void> {
  const response = await fetch(`${baseUrl}/api/knowledge/entries`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title, content }),
  })
  if (!response.ok) {
    throw new Error(`Seren knowledge save failed: ${response.status} ${response.statusText}`)
  }
}

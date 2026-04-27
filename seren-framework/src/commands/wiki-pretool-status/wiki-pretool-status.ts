// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import type { Command, LocalCommandCall } from '../../commands.js'
import { getLastWikiPretoolStatus } from '../../services/wikiPretool/status.js'

function formatDuration(durationMs: number | undefined): string {
  if (typeof durationMs !== 'number' || Number.isNaN(durationMs)) {
    return 'unknown'
  }
  if (durationMs < 1000) {
    return `${durationMs}ms`
  }
  return `${(durationMs / 1000).toFixed(2)}s`
}

function shortenQuery(query: string): string {
  const normalized = query.replace(/\s+/g, ' ').trim()
  return normalized.length > 180
    ? `${normalized.slice(0, 177)}...`
    : normalized
}

export const call: LocalCommandCall = async () => {
  const status = getLastWikiPretoolStatus()

  if (!status) {
    return {
      type: 'text',
      value:
        'No automatic wiki pretool run has been recorded in this Seren session yet.',
    }
  }

  const lines = [
    `Server: ${status.serverName}`,
    `Tool: ${status.toolName}`,
    `Mode: ${status.executionMode}`,
    `Triggered: ${status.success ? 'yes' : 'failed'}`,
    `Query: ${shortenQuery(status.query) || '(empty)'}`,
    `Started: ${status.startedAt}`,
    `Finished: ${status.finishedAt ?? 'still running'}`,
    `Duration: ${formatDuration(status.durationMs)}`,
  ]

  if (status.error) {
    lines.push(`Error: ${status.error}`)
  }

  return {
    type: 'text',
    value: lines.join('\n'),
  }
}

const wikiPretoolStatus = {
  type: 'local',
  name: 'wiki-pretool-status',
  description:
    'Show the latest automatic new-seren-wiki-mcp pretool run for this Seren session',
  immediate: true,
  supportsNonInteractive: true,
  load: () => Promise.resolve({ call }),
} satisfies Command

export default wikiPretoolStatus

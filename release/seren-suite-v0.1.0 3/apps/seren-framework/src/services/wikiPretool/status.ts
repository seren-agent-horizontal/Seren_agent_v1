// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.

export type WikiPretoolStatus =
  | {
      serverName: string
      toolName: string
      executionMode: 'standard' | 'pretool-fast'
      query: string
      startedAt: string
      finishedAt?: string
      durationMs?: number
      success: boolean
      error?: string
    }
  | null

let lastWikiPretoolStatus: WikiPretoolStatus = null

export function setLastWikiPretoolStatus(status: WikiPretoolStatus): void {
  lastWikiPretoolStatus = status
}

export function getLastWikiPretoolStatus(): WikiPretoolStatus {
  return lastWikiPretoolStatus
}

import { appendFileSync, existsSync, mkdirSync } from 'fs'
import { dirname, join } from 'path'
import { getSerenConfigHomeDir, isEnvTruthy } from './envUtils.js'

function getInputTracePath(): string {
  return (
    process.env.SEREN_INPUT_TRACE_FILE ||
    join(getSerenConfigHomeDir(), 'input-trace.log')
  )
}

export function isInputTraceEnabled(): boolean {
  return (
    isEnvTruthy(process.env.SEREN_INPUT_TRACE) ||
    existsSync(join(getSerenConfigHomeDir(), 'input-trace.enabled'))
  )
}

export function inputTraceBytes(value: string | null | undefined): string | null {
  if (value == null) return null
  return Array.from(Buffer.from(value, 'utf8'))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join(' ')
}

export function logInputTrace(
  stage: string,
  payload: Record<string, unknown>,
): void {
  if (!isInputTraceEnabled()) return

  try {
    const path = getInputTracePath()
    mkdirSync(dirname(path), { recursive: true })
    appendFileSync(
      path,
      JSON.stringify({
        ts: new Date().toISOString(),
        pid: process.pid,
        stage,
        ...payload,
      }) + '\n',
    )
  } catch {
    // Input tracing must never interfere with interactive input.
  }
}

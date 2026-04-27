import fs from 'node:fs'
import path from 'node:path'
import { env } from './env.js'

const LOG_PATH = path.join(process.env.HOME ?? '/tmp', '.seren', 'apple-terminal-input-debug.log')

function ensureLogDir() {
  fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true })
}

function sanitize(value: unknown): unknown {
  if (value === undefined || value === null) return value
  if (typeof value === 'string') {
    return {
      text: value,
      codes: Array.from(value).map(ch => ch.charCodeAt(0)),
    }
  }
  if (Array.isArray(value)) {
    return value.map(sanitize)
  }
  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, sanitize(v)]),
    )
  }
  return value
}

export function logAppleTerminalInputDebug(event: string, payload: Record<string, unknown> = {}) {
  if (env.terminal !== 'Apple_Terminal') return
  try {
    ensureLogDir()
    const line = JSON.stringify({
      at: new Date().toISOString(),
      event,
      payload: sanitize(payload),
    })
    fs.appendFileSync(LOG_PATH, `${line}\n`, 'utf8')
  } catch {
    // Best-effort debug logging only.
  }
}

export function resetAppleTerminalInputDebugLog() {
  if (env.terminal !== 'Apple_Terminal') return
  try {
    ensureLogDir()
    fs.writeFileSync(LOG_PATH, '', 'utf8')
  } catch {
    // Best-effort debug logging only.
  }
}

export function getAppleTerminalInputDebugLogPath() {
  return LOG_PATH
}

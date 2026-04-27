// src/shims/bun-bundle.mjs
// Plain ESM JavaScript version of bun-bundle.ts for use under Node.js/tsx.
// In production Bun builds, bun:bundle is resolved by the bundler to compile-time
// constants. Here we read from env vars with the same defaults.

function envBool(key, fallback) {
  const v = process.env[key]
  if (v === undefined) return fallback
  return v === '1' || v === 'true'
}

const FEATURE_FLAGS = {
  PROACTIVE: envBool('SEREN_CODE_PROACTIVE', false),
  KAIROS: envBool('SEREN_CODE_KAIROS', false),
  KAIROS_BRIEF: envBool('SEREN_CODE_KAIROS_BRIEF', false),
  KAIROS_GITHUB_WEBHOOKS: envBool('SEREN_CODE_KAIROS_GITHUB_WEBHOOKS', false),
  BRIDGE_MODE: envBool('SEREN_CODE_BRIDGE_MODE', false),
  DAEMON: envBool('SEREN_CODE_DAEMON', false),
  VOICE_MODE: envBool('SEREN_CODE_VOICE_MODE', false),
  AGENT_TRIGGERS: envBool('SEREN_CODE_AGENT_TRIGGERS', false),
  MONITOR_TOOL: envBool('SEREN_CODE_MONITOR_TOOL', false),
  COORDINATOR_MODE: envBool('SEREN_CODE_COORDINATOR_MODE', false),
  ABLATION_BASELINE: false,
  DUMP_SYSTEM_PROMPT: envBool('SEREN_CODE_DUMP_SYSTEM_PROMPT', false),
  BG_SESSIONS: envBool('SEREN_CODE_BG_SESSIONS', false),
  HISTORY_SNIP: envBool('SEREN_CODE_HISTORY_SNIP', false),
  WORKFLOW_SCRIPTS: envBool('SEREN_CODE_WORKFLOW_SCRIPTS', false),
  CCR_REMOTE_SETUP: envBool('SEREN_CODE_CCR_REMOTE_SETUP', false),
  EXPERIMENTAL_SKILL_SEARCH: envBool('SEREN_CODE_EXPERIMENTAL_SKILL_SEARCH', false),
  ULTRAPLAN: envBool('SEREN_CODE_ULTRAPLAN', false),
  TORCH: envBool('SEREN_CODE_TORCH', false),
  UDS_INBOX: envBool('SEREN_CODE_UDS_INBOX', false),
  FORK_SUBAGENT: envBool('SEREN_CODE_FORK_SUBAGENT', false),
  BUDDY: envBool('SEREN_CODE_BUDDY', false),
  MCP_SKILLS: envBool('SEREN_CODE_MCP_SKILLS', false),
  REACTIVE_COMPACT: envBool('SEREN_CODE_REACTIVE_COMPACT', false),
}

export function feature(name) {
  return FEATURE_FLAGS[name] ?? false
}

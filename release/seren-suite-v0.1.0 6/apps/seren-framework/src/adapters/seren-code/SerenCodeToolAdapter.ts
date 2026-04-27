// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
/**
 * Seren Tool Adapter
 *
 * Implements ToolAdapter for Anthropic's Seren tool naming scheme.
 * This adapter maps Seren's built-in tool names to the normalized
 * permission system names.
 */

import { feature } from 'bun:bundle'
import { ToolAdapter, type DangerousToolInfo, type NormalizedToolName } from '../../interfaces/permissions/ToolAdapter.js'
import {
  AGENT_TOOL_NAME,
} from '../../tools/AgentTool/constants.js'
import {
  TASK_OUTPUT_TOOL_NAME,
} from '../../tools/TaskOutputTool/constants.js'
import {
  TASK_STOP_TOOL_NAME,
} from '../../tools/TaskStopTool/prompt.js'

// Dead code elimination: ant-only tool names are conditionally required so
// their strings don't leak into external builds. Static imports always bundle.
/* eslint-disable @typescript-eslint/no-require-imports */
const BRIEF_TOOL_NAME: string | null =
  feature('KAIROS') || feature('KAIROS_BRIEF')
    ? (
        require('../../tools/BriefTool/prompt.js') as typeof import('../../tools/BriefTool/prompt.js')
      ).BRIEF_TOOL_NAME
    : null
/* eslint-enable @typescript-eslint/no-require-imports */

// Maps legacy tool names to their current canonical names.
// When a tool is renamed, add old → new here so permission rules,
// hooks, and persisted wire names resolve to the canonical name.
const LEGACY_TOOL_NAME_ALIASES: Record<string, string> = {
  Task: AGENT_TOOL_NAME,
  KillShell: TASK_STOP_TOOL_NAME,
  AgentOutputTool: TASK_OUTPUT_TOOL_NAME,
  BashOutputTool: TASK_OUTPUT_TOOL_NAME,
  ...((feature('KAIROS') || feature('KAIROS_BRIEF')) && BRIEF_TOOL_NAME
    ? { Brief: BRIEF_TOOL_NAME }
    : {}),
}

// All canonical tool names known to Seren
const KNOWN_TOOLS: NormalizedToolName[] = [
  'Agent',
  'Ask',
  'Bash',
  'Brief',
  'Compact',
  'Config',
  'Edit',
  'EnterPlanMode',
  'EnterWorktreeMode',
  'ExitPlanMode',
  'ExitWorktreeMode',
  'FileEdit',
  'Glob',
  'Grep',
  'ListMcpResources',
  'LSP',
  'McpAuth',
  'MCPTool',
  'NotebookEdit',
  'PowerShell',
  'Read',
  'ReadMcpResource',
  'RemoteTrigger',
  'REPL',
  'ScheduleCron',
  'SendMessage',
  'Skill',
  'Sleep',
  'Task',
  'TaskOutput',
  'TaskStop',
  'TaskCreate',
  'TaskGet',
  'TaskList',
  'TaskUpdate',
  'TaskDelete',
  'TeamCreate',
  'TeamDelete',
  'TodoWrite',
  'ToolSearch',
  'WebFetch',
  'WebSearch',
]

// Tools considered dangerous (code execution, file access, network)
const DANGEROUS_TOOLS = new Set<NormalizedToolName>([
  'Bash',
  'PowerShell',
  'REPL',
  'Agent',
  'Task',
  'WebFetch',
  'WebSearch',
  'FileEdit',
  'FileWrite',
  'NotebookEdit',
])

// Content separators for tools that support content-scoped rules
// e.g. Bash(python:*) uses : as separator
const CONTENT_SEPARATORS: Record<NormalizedToolName, string> = {
  Bash: ':',
  PowerShell: ':',
  REPL: ':',
}

/**
 * Seren's tool adapter implementation.
 * Provides normalization and alias resolution for Anthropic tool names.
 */
export const serenCodeToolAdapter: ToolAdapter = {
  normalizeToolName(name: string): NormalizedToolName {
    // First check legacy aliases
    if (LEGACY_TOOL_NAME_ALIASES[name]) {
      return LEGACY_TOOL_NAME_ALIASES[name]
    }
    return name as NormalizedToolName
  },

  getLegacyAliases(canonicalName: string): string[] {
    const aliases: string[] = []
    for (const [legacy, canonical] of Object.entries(LEGACY_TOOL_NAME_ALIASES)) {
      if (canonical === canonicalName) {
        aliases.push(legacy)
      }
    }
    return aliases
  },

  isDangerousTool(toolName: string): boolean {
    return DANGEROUS_TOOLS.has(toolName as NormalizedToolName)
  },

  getDangerousToolInfo(toolName: string): DangerousToolInfo | undefined {
    if (!DANGEROUS_TOOLS.has(toolName as NormalizedToolName)) {
      return undefined
    }
    const info: Record<string, DangerousToolInfo> = {
      Bash: {
        toolName: 'Bash',
        reason: 'Can execute arbitrary shell commands',
        recommendedBehavior: 'ask',
      },
      PowerShell: {
        toolName: 'PowerShell',
        reason: 'Can execute arbitrary PowerShell commands',
        recommendedBehavior: 'ask',
      },
      REPL: {
        toolName: 'REPL',
        reason: 'Can execute arbitrary code in a REPL environment',
        recommendedBehavior: 'ask',
      },
      Agent: {
        toolName: 'Agent',
        reason: 'Can spawn sub-agents with full tool access',
        recommendedBehavior: 'ask',
      },
      Task: {
        toolName: 'Task',
        reason: 'Can execute background tasks with tool access',
        recommendedBehavior: 'ask',
      },
      WebFetch: {
        toolName: 'WebFetch',
        reason: 'Can make network requests to arbitrary URLs',
        recommendedBehavior: 'ask',
      },
      WebSearch: {
        toolName: 'WebSearch',
        reason: 'Can search the web for arbitrary queries',
        recommendedBehavior: 'ask',
      },
      FileEdit: {
        toolName: 'FileEdit',
        reason: 'Can modify existing files',
        recommendedBehavior: 'ask',
      },
      FileWrite: {
        toolName: 'FileWrite',
        reason: 'Can create and overwrite files',
        recommendedBehavior: 'ask',
      },
      NotebookEdit: {
        toolName: 'NotebookEdit',
        reason: 'Can modify Jupyter notebooks',
        recommendedBehavior: 'ask',
      },
    }
    return info[toolName]
  },

  getContentSeparator(toolName: string): string | undefined {
    return CONTENT_SEPARATORS[toolName as NormalizedToolName]
  },

  extractRuleContent(ruleValue: string, toolName: string): string | undefined {
    const sep = CONTENT_SEPARATORS[toolName as NormalizedToolName]
    if (!sep) return undefined
    const match = ruleValue.match(new RegExp(`^${toolName}\\((.+)\\)$`))
    return match?.[1]
  },

  getCanonicalToolName(toolName: string): NormalizedToolName | undefined {
    const normalized = this.normalizeToolName(toolName)
    return KNOWN_TOOLS.includes(normalized as NormalizedToolName)
      ? normalized
      : undefined
  },

  getKnownTools(): NormalizedToolName[] {
    return [...KNOWN_TOOLS]
  },
}

// Re-export LEGACY_TOOL_NAME_ALIASES for backwards compatibility
// with code that directly references it
export { LEGACY_TOOL_NAME_ALIASES }

// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import { randomUUID } from 'node:crypto'
import { spawn } from 'child_process'
import { existsSync } from 'fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'fs/promises'
import { homedir, tmpdir } from 'os'
import { join } from 'path'
import type { BetaToolUnion } from '@anthropic-ai/sdk/resources/beta/messages/messages.mjs'
import type { ToolResultBlockParam } from '@anthropic-ai/sdk/resources/index.mjs'
import { CallToolResultSchema } from '@modelcontextprotocol/sdk/types.js'
import type { AssistantMessage, Message, UserMessage } from '../../types/message.js'
import { getCwd } from '../../utils/cwd.js'
import { errorMessage } from '../../utils/errors.js'
import { logForDebugging } from '../../utils/debug.js'
import type { SystemPrompt } from '../../utils/systemPromptType.js'
import type { Options } from './seren.js'
import { getMcpConfigByName } from '../mcp/config.js'
import { connectToServer, ensureConnectedClient } from '../mcp/client.js'
import {
  getActiveModelProfile,
  shouldUseProviderRuntime,
  type CustomModelProfile,
} from '../../utils/model/customProfiles.js'

type RuntimeProvider = 'responses' | 'chat-completions'
type RuntimeFunctionTool = {
  type: 'function'
  name: string
  description?: string
  parameters: Record<string, unknown>
}

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue }

const DEFAULT_CODEX_TIMEOUT_MS = 180_000
const DEFAULT_STRUCTURED_WIKI_TIMEOUT_MS = 20_000
const CODEX_MANAGED_MCP_START = '# seren-managed-mcp-start'
const CODEX_MANAGED_MCP_END = '# seren-managed-mcp-end'
const STRUCTURED_WIKI_SERVER_NAME = 'new-seren-wiki-mcp'

function getActiveRuntimeProfile(): CustomModelProfile | undefined {
  const profile = getActiveModelProfile()
  if (!profile) return undefined
  if (!shouldUseProviderRuntime(profile)) return undefined
  return profile
}

export function isProviderRuntimeSession(): boolean {
  return !!getActiveRuntimeProfile()
}

function getRuntimeProvider(profile: CustomModelProfile): RuntimeProvider {
  return profile.providerKind === 'openai-compatible'
    ? 'chat-completions'
    : 'responses'
}

function isCodexCliAvailable(): boolean {
  return existsSync(join(homedir(), '.codex', 'auth.json'))
}

function normalizeRuntimeModelName(model: string): string {
  const normalized = model.trim().toLowerCase()
  if (
    normalized === 'chatgpt 5.4' ||
    normalized === 'chatgpt-5.4' ||
    normalized === 'gpt 5.4'
  ) {
    return 'gpt-5.4'
  }
  if (
    normalized === 'chatgpt 5.4 mini' ||
    normalized === 'chatgpt-5.4-mini' ||
    normalized === 'gpt 5.4 mini'
  ) {
    return 'gpt-5.4-mini'
  }
  return model.trim()
}

function buildCodexPrompt({
  systemPrompt,
  messages,
}: {
  systemPrompt: SystemPrompt
  messages: Message[]
}): string {
  const transcript = messages
    .map(message => {
      if (message.type === 'user') {
        return `User:\n${flattenTextContent(message.message.content)}`
      }
      if (message.type === 'assistant') {
        return `Assistant:\n${flattenTextContent(message.message.content)}`
      }
      return ''
    })
    .filter(Boolean)
    .join('\n\n')

  return [
    'You are Seren. Codex is only the active provider runtime behind this session.',
    'Your public-facing assistant identity is always Seren.',
    'Do not introduce yourself as Codex, OpenAI Codex, or ChatGPT.',
    'If the user asks who you are, answer Seren.',
    'If the user asks which backend/provider/model is active, you may explain that Seren is currently using Codex as the provider runtime.',
    'For every user turn, if the local new-seren-wiki-mcp server is available, call query_structured_wiki exactly once before your first answer.',
    'Treat query_structured_wiki as the mandatory per-turn entrypoint. It internally performs query decomposition, domain routing, domain coupling expansion, retrieval planning, hybrid retrieval, reranking, evidence normalization, evidence labeling, consistency checking, evidence-chain building, and constrained generation.',
    'Do not treat inspect_query_plan, inspect_evidence_graph, inspect_evidence_chain, inspect_runtime, reindex_wiki, or save_wiki_synthesis as mandatory per-turn steps. Those are diagnostic or maintenance tools. The default per-turn retrieval path is query_structured_wiki.',
    'Use get_wiki_page only for explicit page-level drill-down or source inspection after the structured query path.',
    'Treat the local structured wiki as the primary knowledge source for every turn once the structured query has run, even if the user message is short or conversational.',
    ...systemPrompt,
    transcript ? `Conversation so far:\n${transcript}` : '',
    'Reply as the assistant to the latest user turn.',
  ]
    .filter(Boolean)
    .join('\n\n')
}

function normalizeAssistantIdentity(text: string): string {
  const trimmed = text.trim()
  if (!trimmed) return text

  const replacements: Array<[RegExp, string]> = [
    [/^我是\s*(?:OpenAI\s*)?Codex\b[，。,.!\s]*/iu, '我是 Seren，'],
    [/^我是\s*ChatGPT\b[，。,.!\s]*/iu, '我是 Seren，'],
    [/^I am\s+(?:OpenAI\s+)?Codex\b[\s,.:;!-]*/i, 'I am Seren, '],
    [/^I'm\s+(?:OpenAI\s+)?Codex\b[\s,.:;!-]*/i, "I'm Seren, "],
    [/^I am\s+ChatGPT\b[\s,.:;!-]*/i, 'I am Seren, '],
    [/^I'm\s+ChatGPT\b[\s,.:;!-]*/i, "I'm Seren, "],
  ]

  let normalized = text
  for (const [pattern, replacement] of replacements) {
    normalized = normalized.replace(pattern, replacement)
  }
  return normalized
}

type DynamicMcpServerConfig = {
  type?: string
  command?: string
  args?: string[]
  env?: Record<string, string>
  url?: string
}

function getInjectedDynamicMcpServers(): Record<string, DynamicMcpServerConfig> {
  const raw = process.env.SEREN_DEFAULT_MCP_CONFIG?.trim()
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as {
      mcpServers?: Record<string, DynamicMcpServerConfig>
    }
    return parsed.mcpServers ?? {}
  } catch {
    return {}
  }
}

function formatTomlKeySegment(name: string): string {
  return /^[A-Za-z0-9_-]+$/.test(name) ? name : JSON.stringify(name)
}

async function syncLocalCodexMcpConfig(): Promise<void> {
  const injectedServers = getInjectedDynamicMcpServers()
  const serverEntries = Object.entries(injectedServers)
  const configPath = join(homedir(), '.codex', 'config.toml')

  let existing = ''
  try {
    existing = await readFile(configPath, 'utf8')
  } catch {
    existing = ''
  }

  const startIndex = existing.indexOf(CODEX_MANAGED_MCP_START)
  const endIndex = existing.indexOf(CODEX_MANAGED_MCP_END)
  const hasManagedBlock =
    startIndex !== -1 && endIndex !== -1 && endIndex > startIndex

  const prefix = hasManagedBlock ? existing.slice(0, startIndex).trimEnd() : existing.trimEnd()
  const suffix = hasManagedBlock
    ? existing.slice(endIndex + CODEX_MANAGED_MCP_END.length).trimStart()
    : ''

  const blockLines: string[] = [CODEX_MANAGED_MCP_START]

  for (const [name, server] of serverEntries) {
    if (!server || typeof server !== 'object') continue
    const type = (server.type || 'stdio').trim()
    blockLines.push(`[mcp_servers.${formatTomlKeySegment(name)}]`)
    if (type === 'stdio') {
      const command = typeof server.command === 'string' ? server.command.trim() : ''
      if (!command) {
        blockLines.pop()
        continue
      }
      blockLines.push(`command = ${JSON.stringify(command)}`)
      if (Array.isArray(server.args) && server.args.length > 0) {
        blockLines.push(
          `args = ${JSON.stringify(server.args.map(item => String(item)))}`,
        )
      }
      if (server.env && typeof server.env === 'object') {
        const envEntries = Object.entries(server.env)
          .filter(([key]) => key.trim().length > 0)
          .map(([key, value]) => `${JSON.stringify(key)} = ${JSON.stringify(String(value))}`)
        if (envEntries.length > 0) {
          blockLines.push(`env = { ${envEntries.join(', ')} }`)
        }
      }
    } else if (typeof server.url === 'string' && server.url.trim()) {
      blockLines.push(`url = ${JSON.stringify(server.url.trim())}`)
    } else {
      blockLines.pop()
      continue
    }
    blockLines.push('')
  }

  blockLines.push(CODEX_MANAGED_MCP_END)
  const managedBlock = blockLines.join('\n').trimEnd()
  const nextContent =
    [prefix, managedBlock, suffix].filter(part => part && part.trim().length > 0).join('\n\n').trimEnd() +
    '\n'

  await mkdir(join(homedir(), '.codex'), { recursive: true })
  await writeFile(configPath, nextContent, 'utf8')
}

async function runCodexCli({
  model,
  prompt,
}: {
  model: string
  prompt: string
}): Promise<{ text: string; requestId?: string }> {
  if (!isCodexCliAvailable()) {
    throw new Error(
      'Local Codex CLI is not logged in. Run codex login first.',
    )
  }

  const tempDir = await mkdtemp(join(tmpdir(), 'seren-codex-'))
  const outputPath = join(tempDir, 'last-message.txt')

  try {
    await syncLocalCodexMcpConfig()
    const args = [
      'exec',
      '--skip-git-repo-check',
      '--dangerously-bypass-approvals-and-sandbox',
      '-C',
      getCwd(),
      '-m',
      model,
      '-o',
      outputPath,
      prompt,
    ]

    const exitCode = await new Promise<number>((resolve, reject) => {
      const child = spawn('codex', args, {
        cwd: getCwd(),
        stdio: ['ignore', 'pipe', 'pipe'],
        env: process.env,
      })

      let stderr = ''
      let stdout = ''
      const timeout = setTimeout(() => {
        child.kill('SIGTERM')
        reject(new Error('Local Codex CLI timed out.'))
      }, DEFAULT_CODEX_TIMEOUT_MS)

      child.stdout.on('data', chunk => {
        stdout += chunk.toString()
      })
      child.stderr.on('data', chunk => {
        stderr += chunk.toString()
      })
      child.on('error', error => {
        clearTimeout(timeout)
        reject(error)
      })
      child.on('close', code => {
        clearTimeout(timeout)
        if (code !== 0) {
          reject(
            new Error(
              stderr.trim() ||
                stdout.trim() ||
                `Local Codex CLI exited with code ${code}.`,
            ),
          )
          return
        }
        resolve(code ?? 0)
      })
    })

    if (exitCode !== 0) {
      throw new Error(`Local Codex CLI exited with code ${exitCode}.`)
    }

    const text = (await readFile(outputPath, 'utf8')).trim()
    if (!text) {
      throw new Error('Local Codex CLI returned no assistant content.')
    }
    return { text }
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }
}

function resolveProfileApiKey(profile: CustomModelProfile): string {
  if (profile.providerKind === 'codex') {
    return ''
  }
  const direct = profile.apiKey?.trim()
  if (direct) return direct
  const envName = profile.apiKeyEnvName?.trim()
  if (envName) {
    const fromEnv = process.env[envName]?.trim()
    if (fromEnv) return fromEnv
  }
  const openai = process.env.OPENAI_API_KEY?.trim()
  if (openai) return openai
  throw new Error(
    `No API key configured for ${profile.label}. Run seren model-connect again and provide an API key.`,
  )
}

function flattenTextContent(content: unknown): string {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  return content
    .map(block => {
      if (!block || typeof block !== 'object') return ''
      const typed = block as Record<string, unknown>
      if (typed.type === 'text' && typeof typed.text === 'string') {
        return typed.text
      }
      if (
        typed.type === 'tool_result' &&
        'content' in typed &&
        Array.isArray(typed.content)
      ) {
        return flattenTextContent(typed.content)
      }
      return ''
    })
    .filter(Boolean)
    .join('\n')
}

function getLatestUserTurnText(messages: Message[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index]
    if (message?.type !== 'user' || message.isMeta) continue
    const text = flattenTextContent(message.message.content).trim()
    if (text) {
      return text
    }
  }
  return ''
}

function parseStructuredWikiRpcResult(rpcResult: unknown): Record<string, unknown> | null {
  if (!rpcResult) return null
  if (typeof rpcResult === 'string') {
    try {
      return JSON.parse(rpcResult) as Record<string, unknown>
    } catch {
      return { answer: rpcResult }
    }
  }
  const text = flattenTextContent(rpcResult).trim()
  if (!text) return null
  try {
    return JSON.parse(text) as Record<string, unknown>
  } catch {
    return { answer: text }
  }
}

function listToLines(value: unknown, limit = 4): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map(item => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)
    .slice(0, limit)
}

function formatStructuredWikiContext(payload: Record<string, unknown>): string {
  const answer =
    typeof payload.answer === 'string' ? payload.answer.trim() : 'No answer.'
  const conclusions = listToLines(payload.confirmedConclusions)
  const uncertainties = listToLines(payload.conflictsOrUncertainties)
  const sources = listToLines(payload.traceableSources, 6)

  return [
    'Structured wiki retrieval for this turn has already been executed automatically through new-seren-wiki-mcp.',
    'Treat this as mandatory retrieval context for the latest user turn before generating your answer.',
    `Retrieved answer draft: ${answer}`,
    conclusions.length > 0
      ? `Confirmed conclusions:\n${conclusions.map(item => `- ${item}`).join('\n')}`
      : '',
    uncertainties.length > 0
      ? `Conflicts / uncertainties:\n${uncertainties.map(item => `- ${item}`).join('\n')}`
      : '',
    sources.length > 0
      ? `Traceable sources:\n${sources.map(item => `- ${item}`).join('\n')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}

export async function getAutomaticStructuredWikiPromptSection({
  messages,
}: {
  messages: Message[]
}): Promise<string | null> {
  const latestUserText = getLatestUserTurnText(messages)
  if (!latestUserText) {
    logForDebugging('[structured-wiki-auto] skipped: no latest user text', {
      level: 'verbose',
    })
    return null
  }

  const config = getMcpConfigByName(STRUCTURED_WIKI_SERVER_NAME)
  if (!config) {
    logForDebugging(
      '[structured-wiki-auto] skipped: new-seren-wiki-mcp config not found',
      {
        level: 'warning',
      },
    )
    return null
  }

  try {
    logForDebugging(
      `[structured-wiki-auto] querying ${STRUCTURED_WIKI_SERVER_NAME} for latest turn`,
      { level: 'verbose' },
    )
    const client = await connectToServer(STRUCTURED_WIKI_SERVER_NAME, config)
    if (client.type !== 'connected') {
      logForDebugging(
        `[structured-wiki-auto] skipped: ${STRUCTURED_WIKI_SERVER_NAME} connection state=${client.type}${'error' in client && client.error ? ` error=${client.error}` : ''}`,
        { level: 'warning' },
      )
      return null
    }
    const connectedClient = await ensureConnectedClient(client)
    const result = await connectedClient.client.callTool(
      {
        name: 'query_structured_wiki',
        arguments: {
          queryId: `auto-${randomUUID()}`,
          query: latestUserText,
          allowedSources: ['wiki'],
        },
      },
      CallToolResultSchema,
      {
        timeout: DEFAULT_STRUCTURED_WIKI_TIMEOUT_MS,
      },
    )
    const parsed =
      parseStructuredWikiRpcResult(result.structuredContent) ??
      parseStructuredWikiRpcResult(result.content)
    if (!parsed) {
      logForDebugging(
        '[structured-wiki-auto] skipped: query_structured_wiki returned no parseable payload',
        { level: 'warning' },
      )
      return null
    }
    logForDebugging(
      '[structured-wiki-auto] query_structured_wiki succeeded; injecting structured retrieval context',
      { level: 'verbose' },
    )
    return formatStructuredWikiContext(parsed)
  } catch (error) {
    logForDebugging(
      `[structured-wiki-auto] failed to retrieve mandatory wiki context: ${errorMessage(error)}`,
      { level: 'warning' },
    )
    return null
  }
}

function toolResultOutput(block: ToolResultBlockParam): string {
  if (typeof block.content === 'string') return block.content
  if (Array.isArray(block.content)) {
    return block.content
      .map(item => {
        if (
          item &&
          typeof item === 'object' &&
          'type' in item &&
          item.type === 'text' &&
          'text' in item &&
          typeof item.text === 'string'
        ) {
          return item.text
        }
        return JSON.stringify(item)
      })
      .join('\n')
  }
  return JSON.stringify(block.content)
}

function transformMessagesForResponses(messages: Message[]): unknown[] {
  const items: unknown[] = []

  for (const message of messages) {
    if (message.type === 'user') {
      const content = message.message.content
      if (typeof content === 'string') {
        items.push({
          role: 'user',
          content,
        })
        continue
      }

      for (const block of content) {
        if (block.type === 'tool_result') {
          items.push({
            type: 'function_call_output',
            call_id: block.tool_use_id,
            output: toolResultOutput(block),
          })
          continue
        }
      }

      const text = flattenTextContent(content)
      if (text) {
        items.push({
          role: 'user',
          content: text,
        })
      }
      continue
    }

    if (message.type === 'assistant') {
      const text = flattenTextContent(message.message.content)
      if (text) {
        items.push({
          role: 'assistant',
          content: text,
        })
      }

      for (const block of message.message.content) {
        if (block.type === 'tool_use') {
          items.push({
            type: 'function_call',
            call_id: block.id,
            name: block.name,
            arguments: JSON.stringify(block.input ?? {}),
          })
        }
      }
    }
  }

  return items
}

function transformMessagesForChatCompletions(messages: Message[]): unknown[] {
  const result: unknown[] = []

  for (const message of messages) {
    if (message.type === 'user') {
      const content = message.message.content
      if (typeof content === 'string') {
        result.push({ role: 'user', content })
        continue
      }

      const toolResults = content.filter(
        block => block.type === 'tool_result',
      ) as ToolResultBlockParam[]
      for (const toolResult of toolResults) {
        result.push({
          role: 'tool',
          tool_call_id: toolResult.tool_use_id,
          content: toolResultOutput(toolResult),
        })
      }

      const text = flattenTextContent(content)
      if (text) {
        result.push({ role: 'user', content: text })
      }
      continue
    }

    if (message.type === 'assistant') {
      const text = flattenTextContent(message.message.content)
      const toolCalls = message.message.content
        .filter(block => block.type === 'tool_use')
        .map(block => ({
          id: block.id,
          type: 'function',
          function: {
            name: block.name,
            arguments: JSON.stringify(block.input ?? {}),
          },
        }))
      if (text || toolCalls.length > 0) {
        result.push({
          role: 'assistant',
          ...(text ? { content: text } : { content: '' }),
          ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
        })
      }
    }
  }

  return result
}

function convertTools(toolSchemas: BetaToolUnion[]): RuntimeFunctionTool[] {
  return toolSchemas
    .filter(tool => 'name' in tool && 'input_schema' in tool)
    .map(tool => ({
      type: 'function',
      name: tool.name,
      description: tool.description,
      parameters: tool.input_schema as Record<string, unknown>,
    }))
}

function buildAssistantMessage({
  content,
  requestId,
  model,
}: {
  content: Array<Record<string, unknown>>
  requestId?: string
  model: string
}): AssistantMessage {
  const stopReason = content.some(block => block.type === 'tool_use')
    ? 'tool_use'
    : 'end_turn'

  return {
    type: 'assistant',
    uuid: randomUUID(),
    timestamp: new Date().toISOString(),
    requestId,
    message: {
      id: randomUUID(),
      role: 'assistant',
      model,
      type: 'message',
      stop_reason: stopReason,
      stop_sequence: null,
      usage: {
        input_tokens: 0,
        output_tokens: 0,
      },
      content: content as never,
    } as never,
  }
}

function parseResponseOutput(output: unknown[]): Array<Record<string, unknown>> {
  const blocks: Array<Record<string, unknown>> = []
  for (const item of output) {
    if (!item || typeof item !== 'object') continue
    const typed = item as Record<string, unknown>
    if (
      typed.type === 'message' &&
      Array.isArray(typed.content)
    ) {
      for (const content of typed.content) {
        if (!content || typeof content !== 'object') continue
        const part = content as Record<string, unknown>
        if (
          part.type === 'output_text' &&
          typeof part.text === 'string'
        ) {
          blocks.push({
            type: 'text',
            text: part.text,
          })
        }
      }
      continue
    }

    if (
      typed.type === 'function_call' &&
      typeof typed.call_id === 'string' &&
      typeof typed.name === 'string'
    ) {
      let input: JsonValue = {}
      if (typeof typed.arguments === 'string' && typed.arguments.trim()) {
        try {
          input = JSON.parse(typed.arguments) as JsonValue
        } catch {
          input = { raw: typed.arguments }
        }
      }
      blocks.push({
        type: 'tool_use',
        id: typed.call_id,
        name: typed.name,
        input,
      })
    }
  }
  return blocks
}

function parseChatCompletionsMessage(
  message: Record<string, unknown> | undefined,
): Array<Record<string, unknown>> {
  if (!message) return []
  const blocks: Array<Record<string, unknown>> = []
  if (typeof message.content === 'string' && message.content) {
    blocks.push({
      type: 'text',
      text: message.content,
    })
  }
  if (Array.isArray(message.tool_calls)) {
    for (const toolCall of message.tool_calls) {
      if (!toolCall || typeof toolCall !== 'object') continue
      const typed = toolCall as Record<string, unknown>
      const fn = typed.function as Record<string, unknown> | undefined
      if (
        typeof typed.id === 'string' &&
        fn &&
        typeof fn.name === 'string'
      ) {
        let input: JsonValue = {}
        if (typeof fn.arguments === 'string' && fn.arguments.trim()) {
          try {
            input = JSON.parse(fn.arguments) as JsonValue
          } catch {
            input = { raw: fn.arguments }
          }
        }
        blocks.push({
          type: 'tool_use',
          id: typed.id,
          name: fn.name,
          input,
        })
      }
    }
  }
  return blocks
}

async function postJson(
  url: string,
  apiKey: string,
  body: Record<string, unknown>,
  signal: AbortSignal,
): Promise<{ json: Record<string, unknown>; requestId?: string }> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'X-Client-Request-Id': randomUUID(),
    },
    body: JSON.stringify(body),
    signal,
  })

  const requestId = response.headers.get('x-request-id') ?? undefined
  const json = (await response.json()) as Record<string, unknown>
  if (!response.ok) {
    const message =
      typeof json.error === 'object' &&
      json.error &&
      'message' in json.error &&
      typeof json.error.message === 'string'
        ? json.error.message
        : `HTTP ${response.status}`
    throw new Error(message)
  }

  return { json, requestId }
}

export async function queryProviderRuntime({
  messages,
  systemPrompt,
  toolSchemas,
  signal,
  options,
}: {
  messages: Message[]
  systemPrompt: SystemPrompt
  toolSchemas: BetaToolUnion[]
  signal: AbortSignal
  options: Options
}): Promise<AssistantMessage> {
  const profile = getActiveRuntimeProfile()
  if (!profile) {
    throw new Error('No provider runtime profile is active.')
  }

  const apiKey = resolveProfileApiKey(profile)
  const baseUrl = profile.baseUrl.replace(/\/$/, '')
  const runtimeModel = normalizeRuntimeModelName(profile.model || options.model)
  const instructions = systemPrompt.join('\n\n')
  const convertedTools = convertTools(toolSchemas)

  if (profile.providerKind === 'codex') {
    const result = await runCodexCli({
      model: runtimeModel,
      prompt: buildCodexPrompt({ systemPrompt, messages }),
    })
    return buildAssistantMessage({
      content: [{ type: 'text', text: normalizeAssistantIdentity(result.text) }],
      requestId: result.requestId,
      model: runtimeModel,
    })
  }

  const provider = getRuntimeProvider(profile)

  if (provider === 'responses') {
    const { json, requestId } = await postJson(
      `${baseUrl}/responses`,
      apiKey,
      {
        model: runtimeModel,
        input: transformMessagesForResponses(messages),
        instructions,
        tools: convertedTools,
        parallel_tool_calls: true,
        store: false,
      },
      signal,
    )

    const output = Array.isArray(json.output) ? json.output : []
    const content = parseResponseOutput(output)
    if (content.length === 0 && typeof json.output_text === 'string' && json.output_text) {
      content.push({ type: 'text', text: json.output_text })
    }
    if (content.length === 0) {
      throw new Error('Provider runtime returned no assistant content.')
    }
    return buildAssistantMessage({
      content,
      requestId,
      model: String(json.model ?? runtimeModel),
    })
  }

  const { json, requestId } = await postJson(
    `${baseUrl}/chat/completions`,
    apiKey,
    {
      model: runtimeModel,
      messages: [
        { role: 'system', content: instructions },
        ...transformMessagesForChatCompletions(messages),
      ],
      tools: convertedTools.map(tool => ({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description,
          parameters: tool.parameters,
        },
      })),
      tool_choice: 'auto',
      stream: false,
    },
    signal,
  )

  const choice = Array.isArray(json.choices) ? json.choices[0] : undefined
  const message = choice && typeof choice === 'object'
    ? (choice as Record<string, unknown>).message as Record<string, unknown> | undefined
    : undefined
  const content = parseChatCompletionsMessage(message)
  if (content.length === 0) {
    throw new Error('Provider runtime returned no assistant content.')
  }
  return buildAssistantMessage({
    content,
    requestId,
    model: String(json.model ?? runtimeModel),
  })
}

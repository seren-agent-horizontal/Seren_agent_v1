// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import { Server } from '@modelcontextprotocol/sdk/server/index.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolResult,
  type ListToolsResult,
  type Tool,
} from '@modelcontextprotocol/sdk/types.js'
import MACRO from '../shims/macro.js'
import {
  querySerenKnowledge,
  saveSerenKnowledgeEntry,
  type SerenKnowledgeQueryResult,
} from '../adapters/seren/KnowledgeBridge.js'

const DEFAULT_BASE_URL =
  process.env.SEREN_ORCHESTRATOR_BASE_URL ||
  process.env.SEREN_ORCHESTRATOR_URL ||
  process.env.TEACHER_AGENT_BASE_URL ||
  'http://127.0.0.1:8000'

const TOOLS: Tool[] = [
  {
    name: 'query_seren_knowledge',
    description:
      'Search Seren local knowledge and return the most relevant notes, excerpts, and source paths.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Natural-language knowledge query.',
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'save_seren_knowledge_entry',
    description:
      'Save a durable knowledge entry into Seren local knowledge for future retrieval.',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Knowledge entry title.',
        },
        content: {
          type: 'string',
          description: 'Knowledge entry markdown or text body.',
        },
      },
      required: ['title', 'content'],
      additionalProperties: false,
    },
  },
]

function toTextResult(payload: unknown): CallToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(payload, null, 2),
      },
    ],
  }
}

function formatKnowledgeSummary(result: SerenKnowledgeQueryResult): string {
  const header = `Knowledge root: ${result.knowledge_root}\nDocuments: ${result.document_count}\nHits: ${result.hits.length}`
  if (result.hits.length === 0) {
    return `${header}\n\nNo matching knowledge entries found.`
  }
  const lines = result.hits.map((hit, index) => {
    const score = hit.score !== undefined ? ` score=${hit.score}` : ''
    return `${index + 1}. ${hit.title}${score}\nPath: ${hit.path}\nExcerpt: ${hit.excerpt}`
  })
  return `${header}\n\n${lines.join('\n\n')}`
}

async function handleCallTool(
  name: string,
  args: Record<string, unknown> | undefined,
): Promise<CallToolResult> {
  if (name === 'query_seren_knowledge') {
    const query = typeof args?.query === 'string' ? args.query.trim() : ''
    if (!query) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'query is required' }],
      }
    }
    const result = await querySerenKnowledge(query, DEFAULT_BASE_URL)
    return {
      content: [
        {
          type: 'text',
          text: formatKnowledgeSummary(result),
        },
      ],
      structuredContent: result as never,
    }
  }

  if (name === 'save_seren_knowledge_entry') {
    const title = typeof args?.title === 'string' ? args.title.trim() : ''
    const content = typeof args?.content === 'string' ? args.content.trim() : ''
    if (!title || !content) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'title and content are required' }],
      }
    }
    await saveSerenKnowledgeEntry(title, content, DEFAULT_BASE_URL)
    return toTextResult({
      ok: true,
      title,
      saved_to: DEFAULT_BASE_URL,
    })
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unknown tool: ${name}` }],
  }
}

export async function startSerenKnowledgeMcp(): Promise<void> {
  const server = new Server(
    {
      name: 'seren-knowledge',
      version: MACRO.VERSION,
    },
    {
      capabilities: {
        tools: {},
      },
    },
  )

  server.setRequestHandler(
    ListToolsRequestSchema,
    async (): Promise<ListToolsResult> => ({ tools: TOOLS }),
  )

  server.setRequestHandler(
    CallToolRequestSchema,
    async ({ params }): Promise<CallToolResult> =>
      handleCallTool(params.name, params.arguments as Record<string, unknown> | undefined),
  )

  const transport = new StdioServerTransport()
  await server.connect(transport)
}

void startSerenKnowledgeMcp()

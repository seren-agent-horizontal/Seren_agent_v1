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
  getSerenWikiPage,
  getSerenWikiStatus,
  querySerenWiki,
  saveSerenWikiSynthesis,
  searchSerenWikiPages,
} from '../adapters/wiki/WikiBridge.js'

const TOOLS: Tool[] = [
  {
    name: 'get_seren_wiki_status',
    description:
      'Get Seren wiki knowledge base status, counts, recent log headings, pending sources, and recent jobs.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'search_seren_wiki_pages',
    description:
      'Search the Seren wiki knowledge base for matching pages by title, path, tags, excerpt, and body.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Natural-language search query.',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results to return.',
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_seren_wiki_page',
    description:
      'Get a Seren wiki page by wiki path, slug, or title and return its content and metadata.',
    inputSchema: {
      type: 'object',
      properties: {
        identifier: {
          type: 'string',
          description: 'wikiPath, slug, or exact title.',
        },
      },
      required: ['identifier'],
      additionalProperties: false,
    },
  },
  {
    name: 'query_seren_wiki',
    description:
      'Query the Seren wiki and return a concise answer with the most relevant page hits.',
    inputSchema: {
      type: 'object',
      properties: {
        question: {
          type: 'string',
          description: 'Question to answer from the wiki knowledge base.',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of supporting hits to include.',
        },
      },
      required: ['question'],
      additionalProperties: false,
    },
  },
  {
    name: 'save_seren_wiki_synthesis',
    description:
      'Save a durable synthesis page into wiki/syntheses for future retrieval.',
    inputSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Synthesis page title.',
        },
        content: {
          type: 'string',
          description: 'Markdown body to save.',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional page tags.',
        },
        relatedPages: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional related wiki page paths.',
        },
      },
      required: ['title', 'content'],
      additionalProperties: false,
    },
  },
]

function toTextResult(payload: unknown): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
  }
}

async function handleCallTool(
  name: string,
  args: Record<string, unknown> | undefined,
): Promise<CallToolResult> {
  if (name === 'get_seren_wiki_status') {
    const result = await getSerenWikiStatus()
    return { ...toTextResult(result), structuredContent: result as never }
  }

  if (name === 'search_seren_wiki_pages') {
    const query = typeof args?.query === 'string' ? args.query.trim() : ''
    const limit =
      typeof args?.limit === 'number' && Number.isFinite(args.limit)
        ? args.limit
        : undefined
    if (!query) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'query is required' }],
      }
    }
    const result = await searchSerenWikiPages(query, limit)
    return { ...toTextResult(result), structuredContent: result as never }
  }

  if (name === 'get_seren_wiki_page') {
    const identifier =
      typeof args?.identifier === 'string' ? args.identifier.trim() : ''
    if (!identifier) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'identifier is required' }],
      }
    }
    const result = await getSerenWikiPage(identifier)
    if (!result) {
      return {
        isError: true,
        content: [{ type: 'text', text: `No wiki page found for: ${identifier}` }],
      }
    }
    return { ...toTextResult(result), structuredContent: result as never }
  }

  if (name === 'query_seren_wiki') {
    const question =
      typeof args?.question === 'string' ? args.question.trim() : ''
    const limit =
      typeof args?.limit === 'number' && Number.isFinite(args.limit)
        ? args.limit
        : undefined
    if (!question) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'question is required' }],
      }
    }
    const result = await querySerenWiki(question, limit)
    return { ...toTextResult(result), structuredContent: result as never }
  }

  if (name === 'save_seren_wiki_synthesis') {
    const title = typeof args?.title === 'string' ? args.title.trim() : ''
    const content = typeof args?.content === 'string' ? args.content.trim() : ''
    const tags = Array.isArray(args?.tags)
      ? args.tags.filter((item): item is string => typeof item === 'string')
      : undefined
    const relatedPages = Array.isArray(args?.relatedPages)
      ? args.relatedPages.filter(
          (item): item is string => typeof item === 'string',
        )
      : undefined
    if (!title || !content) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'title and content are required' }],
      }
    }
    const result = await saveSerenWikiSynthesis({
      title,
      content,
      tags,
      relatedPages,
    })
    return { ...toTextResult(result), structuredContent: result as never }
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unknown tool: ${name}` }],
  }
}

export async function startSerenWikiMcp(): Promise<void> {
  const server = new Server(
    {
      name: 'seren-wiki',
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
      handleCallTool(
        params.name,
        params.arguments as Record<string, unknown> | undefined,
      ),
  )

  const transport = new StdioServerTransport()
  await server.connect(transport)
}

void startSerenWikiMcp()

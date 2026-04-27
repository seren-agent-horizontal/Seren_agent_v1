// Seren Commercial Build Marker: vendored and modified for the Seren commercial agent platform.
import { promises as fs } from 'node:fs'
import path from 'node:path'
import Fuse from 'fuse.js'
import { stringify as stringifyYaml } from 'yaml'
import { parseFrontmatter } from '../../utils/frontmatterParser.js'

export type SerenWikiPage = {
  wikiPath: string
  repoPath: string
  slug: string[]
  title: string
  type: string
  tags: string[]
  relatedPages: string[]
  updated: string
  excerpt: string
  body: string
}

export type SerenWikiSearchHit = {
  title: string
  wikiPath: string
  repoPath: string
  type: string
  excerpt: string
  score?: number
  tags: string[]
}

export type SerenWikiStatus = {
  root: string
  exists: boolean
  counts: {
    sources: number
    concepts: number
    entities: number
    syntheses: number
    total: number
  }
  overviewTheme: string
  recentLogHeadings: string[]
  pendingSources: string[]
  recentJobs: Array<Record<string, unknown>>
}

export type SerenWikiQueryResult = {
  question: string
  root: string
  answer: string
  hits: SerenWikiSearchHit[]
}

const DEFAULT_KNOWLEDGE_ROOT = '/Users/shiziyu/Desktop/mm-agent-suite/my-wiki'
const DEFAULT_SEARCH_LIMIT = 8

function getKnowledgeRoot(): string {
  return (
    process.env.SEREN_WIKI_ROOT ||
    process.env.SEREN_MM_WIKI_ROOT ||
    process.env.SEREN_WIKI_KNOWLEDGE_ROOT ||
    DEFAULT_KNOWLEDGE_ROOT
  )
}

function getWikiRoot(): string {
  return path.join(getKnowledgeRoot(), 'wiki')
}

function getRawSourcesRoot(): string {
  return path.join(getKnowledgeRoot(), 'raw', 'sources')
}

function getJobsRoot(): string {
  return path.join(getKnowledgeRoot(), '.system', 'jobs')
}

function toPosix(value: string): string {
  return value.split(path.sep).join(path.posix.sep)
}

async function fileExists(targetPath: string): Promise<boolean> {
  try {
    await fs.access(targetPath)
    return true
  } catch {
    return false
  }
}

async function listMarkdownFiles(root: string): Promise<string[]> {
  if (!(await fileExists(root))) {
    return []
  }
  const entries = await fs.readdir(root, { withFileTypes: true })
  const files = await Promise.all(
    entries.map(async entry => {
      const fullPath = path.join(root, entry.name)
      if (entry.isDirectory()) {
        return listMarkdownFiles(fullPath)
      }
      if (entry.isFile() && entry.name.endsWith('.md')) {
        return [fullPath]
      }
      return []
    }),
  )
  return files.flat().sort((a, b) => a.localeCompare(b))
}

function stripMdExtension(value: string): string {
  return value.endsWith('.md') ? value.slice(0, -3) : value
}

function normalizeRelatedPath(fromWikiPath: string, target: string): string {
  const baseDir = path.posix.dirname(fromWikiPath)
  return path.posix.normalize(path.posix.join(baseDir, target))
}

function getExcerpt(content: string): string {
  const lines = content
    .split('\n')
    .map(line => line.trim())
    .filter(
      line =>
        Boolean(line) &&
        !line.startsWith('#') &&
        !line.startsWith('- [') &&
        !line.startsWith('```'),
    )
  return lines[0] ?? 'No summary yet.'
}

function getOverviewThemeFromBody(body: string): string {
  const themeMatch = body.match(/## Theme\s+([\s\S]*?)\n## /)
  return themeMatch?.[1]?.trim() ?? 'Not set'
}

async function listRecentJobs(limit = 8): Promise<Array<Record<string, unknown>>> {
  const jobsRoot = getJobsRoot()
  if (!(await fileExists(jobsRoot))) {
    return []
  }
  const files = (await fs.readdir(jobsRoot))
    .filter(name => name.endsWith('.json'))
    .sort((a, b) => b.localeCompare(a))
    .slice(0, limit)
  const jobs = await Promise.all(
    files.map(async name => {
      const fullPath = path.join(jobsRoot, name)
      try {
        const raw = await fs.readFile(fullPath, 'utf8')
        const parsed = JSON.parse(raw) as Record<string, unknown>
        return {
          file: name,
          id: parsed.id ?? stripMdExtension(name),
          taskType: parsed.taskType ?? parsed.type ?? 'unknown',
          status: parsed.status ?? 'unknown',
          createdAt: parsed.createdAt ?? parsed.created_at ?? '',
        }
      } catch {
        return {
          file: name,
          id: stripMdExtension(name),
          taskType: 'unknown',
          status: 'unknown',
        }
      }
    }),
  )
  return jobs
}

export async function getSerenWikiPages(): Promise<SerenWikiPage[]> {
  const wikiRoot = getWikiRoot()
  const files = await listMarkdownFiles(wikiRoot)
  const pages = await Promise.all(
    files
      .filter(file => !file.endsWith('README.md'))
      .map(async file => {
        const raw = await fs.readFile(file, 'utf8')
        const parsed = parseFrontmatter(raw, file)
        const wikiPath = toPosix(path.relative(wikiRoot, file))
        const type =
          typeof parsed.frontmatter.type === 'string'
            ? parsed.frontmatter.type
            : 'unknown'
        const title =
          typeof parsed.frontmatter.title === 'string' &&
          parsed.frontmatter.title.trim()
            ? parsed.frontmatter.title.trim()
            : stripMdExtension(path.basename(wikiPath))
        const tags = Array.isArray(parsed.frontmatter.tags)
          ? parsed.frontmatter.tags.filter(
              (item): item is string => typeof item === 'string',
            )
          : []
        const relatedPages = Array.isArray(parsed.frontmatter.related_pages)
          ? parsed.frontmatter.related_pages
              .filter((item): item is string => typeof item === 'string')
              .map(item => normalizeRelatedPath(wikiPath, item))
          : []
        return {
          wikiPath,
          repoPath: `wiki/${wikiPath}`,
          slug: stripMdExtension(wikiPath).split('/'),
          title,
          type,
          tags,
          relatedPages,
          updated:
            typeof parsed.frontmatter.updated === 'string'
              ? parsed.frontmatter.updated
              : '',
          excerpt: getExcerpt(parsed.content),
          body: parsed.content.trim(),
        }
      }),
  )
  return pages.sort((a, b) => a.wikiPath.localeCompare(b.wikiPath))
}

export async function getSerenWikiStatus(): Promise<SerenWikiStatus> {
  const wikiRoot = getWikiRoot()
  const exists = await fileExists(wikiRoot)
  if (!exists) {
    return {
      root: getKnowledgeRoot(),
      exists: false,
      counts: {
        sources: 0,
        concepts: 0,
        entities: 0,
        syntheses: 0,
        total: 0,
      },
      overviewTheme: 'Not set',
      recentLogHeadings: [],
      pendingSources: [],
      recentJobs: [],
    }
  }

  const pages = await getSerenWikiPages()
  const counts = pages.reduce(
    (acc, page) => {
      if (page.type === 'source') acc.sources += 1
      if (page.type === 'concept') acc.concepts += 1
      if (page.type === 'entity') acc.entities += 1
      if (page.type === 'synthesis') acc.syntheses += 1
      acc.total += 1
      return acc
    },
    { sources: 0, concepts: 0, entities: 0, syntheses: 0, total: 0 },
  )

  const overviewPage = pages.find(page => page.wikiPath === 'overview.md')
  const logPage = pages.find(page => page.wikiPath === 'log.md')
  const recentLogHeadings = logPage
    ? logPage.body
        .split('\n')
        .filter(line => line.startsWith('## '))
        .slice(-6)
        .reverse()
    : []

  const sourceSummaryFiles = new Set<string>()
  for (const page of pages.filter(page => page.wikiPath.startsWith('sources/'))) {
    const raw = await fs.readFile(path.join(wikiRoot, page.wikiPath), 'utf8')
    const parsed = parseFrontmatter(raw)
    const frontmatterFiles = Array.isArray(parsed.frontmatter.source_files)
      ? parsed.frontmatter.source_files
      : []
    for (const sourceFile of frontmatterFiles) {
      if (typeof sourceFile === 'string') {
        sourceSummaryFiles.add(sourceFile)
      }
    }
  }

  const rawSourcesRoot = getRawSourcesRoot()
  const pendingSources =
    !(await fileExists(rawSourcesRoot))
      ? []
      : (await fs.readdir(rawSourcesRoot, { withFileTypes: true }))
          .filter(entry => entry.isFile() && entry.name !== 'README.md')
          .map(entry => `raw/sources/${entry.name}`)
          .filter(relativePath => !sourceSummaryFiles.has(relativePath))
          .sort()

  return {
    root: getKnowledgeRoot(),
    exists: true,
    counts,
    overviewTheme: overviewPage
      ? getOverviewThemeFromBody(overviewPage.body)
      : 'Not set',
    recentLogHeadings,
    pendingSources,
    recentJobs: await listRecentJobs(8),
  }
}

export async function searchSerenWikiPages(
  query: string,
  limit = DEFAULT_SEARCH_LIMIT,
): Promise<SerenWikiSearchHit[]> {
  const pages = await getSerenWikiPages()
  const trimmedQuery = query.trim()
  if (!trimmedQuery) {
    return pages.slice(0, limit).map(page => ({
      title: page.title,
      wikiPath: page.wikiPath,
      repoPath: page.repoPath,
      type: page.type,
      excerpt: page.excerpt,
      tags: page.tags,
    }))
  }

  const fuse = new Fuse(pages, {
    includeScore: true,
    threshold: 0.42,
    ignoreLocation: true,
    keys: [
      { name: 'title', weight: 0.45 },
      { name: 'wikiPath', weight: 0.2 },
      { name: 'tags', weight: 0.15 },
      { name: 'excerpt', weight: 0.1 },
      { name: 'body', weight: 0.1 },
    ],
  })

  return fuse.search(trimmedQuery, { limit }).map(result => ({
    title: result.item.title,
    wikiPath: result.item.wikiPath,
    repoPath: result.item.repoPath,
    type: result.item.type,
    excerpt: result.item.excerpt,
    tags: result.item.tags,
    score: result.score,
  }))
}

export async function getSerenWikiPage(
  identifier: string,
): Promise<SerenWikiPage | null> {
  const pages = await getSerenWikiPages()
  const trimmed = identifier.trim()
  if (!trimmed) {
    return null
  }

  const normalized = trimmed.endsWith('.md') ? trimmed : `${trimmed}.md`
  const normalizedPosix = toPosix(normalized)

  return (
    pages.find(page => page.wikiPath === normalizedPosix) ??
    pages.find(page => page.slug.join('/') === stripMdExtension(trimmed)) ??
    pages.find(page => page.title.toLowerCase() === trimmed.toLowerCase()) ??
    null
  )
}

export async function querySerenWiki(
  question: string,
  limit = 5,
): Promise<SerenWikiQueryResult> {
  const hits = await searchSerenWikiPages(question, limit)
  const status = await getSerenWikiStatus()
  if (hits.length === 0) {
    return {
      question,
      root: status.root,
      answer:
        'No relevant wiki pages were found for this question in the current Seren wiki knowledge base.',
      hits,
    }
  }

  const answerLines = hits.map(
    (hit, index) =>
      `${index + 1}. ${hit.title} (${hit.repoPath}) — ${hit.excerpt}`,
  )

  return {
    question,
    root: status.root,
    answer: `Found ${hits.length} relevant wiki page(s):\n${answerLines.join('\n')}`,
    hits,
  }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function saveSerenWikiSynthesis(input: {
  title: string
  content: string
  tags?: string[]
  relatedPages?: string[]
}): Promise<{ wikiPath: string; repoPath: string }> {
  const wikiRoot = getWikiRoot()
  const synthesesRoot = path.join(wikiRoot, 'syntheses')
  await fs.mkdir(synthesesRoot, { recursive: true })

  const dateStamp = new Date().toISOString().slice(0, 10)
  const slug = slugify(input.title) || 'untitled-synthesis'
  const fileName = `${dateStamp}_${slug}.md`
  const fullPath = path.join(synthesesRoot, fileName)
  const wikiPath = toPosix(path.relative(wikiRoot, fullPath))
  const frontmatter = stringifyYaml({
    title: input.title,
    type: 'synthesis',
    updated: new Date().toISOString(),
    tags: input.tags && input.tags.length > 0 ? input.tags : undefined,
    related_pages:
      input.relatedPages && input.relatedPages.length > 0
        ? input.relatedPages
        : undefined,
  }).trim()

  const markdown = `---\n${frontmatter}\n---\n\n${input.content.trim()}\n`
  await fs.writeFile(fullPath, markdown, 'utf8')

  return {
    wikiPath,
    repoPath: `wiki/${wikiPath}`,
  }
}

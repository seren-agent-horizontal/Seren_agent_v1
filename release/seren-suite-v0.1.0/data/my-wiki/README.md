# wiki-kit control plane

This repository is now a working product shell around the original wiki-kit pattern:

- `raw/` remains the human-managed source inbox
- `wiki/` remains the persistent knowledge layer
- `CLAUDE.md` remains the agent operating contract
- a Next.js control plane now provides API routes, a browser UI, and a worker loop backed by `codex exec`

The result is a simple system for users:

1. Upload source files
2. Run or queue ingestion jobs
3. Ask questions against the wiki
4. Save reusable answers as syntheses
5. Run scheduled lint jobs to keep the wiki coherent

## Architecture

```text
my-wiki/
├── app/                         # Next.js UI + API routes
│   └── api/
│       ├── agent/execute        # Generic Codex receiver
│       ├── jobs                 # Queue API
│       ├── jobs/run-next        # Manual worker trigger
│       ├── sources/upload       # Human upload flow into raw/sources
│       └── status               # Dashboard summary
├── components/                  # UI components
├── lib/                         # Codex runner, prompt builders, jobs, wiki helpers
├── scripts/worker.ts            # Polling worker + lint scheduler
├── raw/                         # Human-managed source files and assets
├── templates/                   # Markdown templates for wiki pages
├── wiki/                        # LLM-maintained knowledge layer
├── CLAUDE.md                    # Operation rules for the agent
└── .system/jobs                 # File-backed queue state
```

## Stack

- Backend: Next.js route handlers on Node.js
- Storage: local filesystem in this repository
- UI: React via Next.js App Router
- Scheduler: `node-cron` plus a polling worker
- Agent: local `codex exec`, guided by `CLAUDE.md`

## Setup

1. Install dependencies:

```bash
npm install
```

2. Optional configuration:

```bash
cp .env.example .env.local
```

Environment variables:

- `CODEX_MODEL`: optional explicit model name for `codex exec`
- `WORKER_POLL_MS`: worker polling interval in milliseconds
- `LINT_CRON`: cron expression for automatic lint job creation

3. Start the web app:

```bash
npm run dev
```

4. In a second terminal, start the worker:

```bash
npm run worker
```

The app will then be available at `http://localhost:3000`.

## End-to-End Flow

### 1. Set the research scope

Edit `wiki/overview.md` first. Keep these concrete:

- theme
- purpose
- scope
- out of scope
- hypotheses
- deliverables

Without this page, ingestion quality drifts.

### 2. Upload source files

Use the dashboard upload button or write files into `raw/sources/` yourself.

The agent must never edit `raw/`. The upload route is the human/admin ingestion path.

### 3. Ingest

Choose a pending source and either:

- run it immediately from the UI
- queue it and let the worker process it

The ingestion prompt always points the agent at `CLAUDE.md`, then requires updates to:

- `wiki/sources/`
- `wiki/concepts/` or `wiki/entities/` when needed
- `wiki/open-questions.md` when new gaps appear
- `wiki/index.md`
- `wiki/log.md`

### 4. Query

Ask questions through the dashboard. The query flow is designed to:

- read `wiki/index.md` first
- answer from `wiki/`, not from raw conversation memory
- cite relevant wiki pages
- optionally save reusable answers to `wiki/syntheses/`

### 5. Lint

Run lint manually or let the worker enqueue it on the configured schedule.

Lint results should land in `wiki/maintenance/lint-reports/` and should also update:

- `wiki/index.md`
- `wiki/log.md`
- `wiki/open-questions.md` when needed

## API Routes

### `POST /api/agent/execute`

Generic Codex receiver. Supported modes:

- `custom`
- `ingest`
- `query`
- `lint`

Example:

```json
{
  "mode": "query",
  "payload": {
    "question": "What are the strongest conclusions in the wiki so far?",
    "saveToSynthesis": true
  }
}
```

### `POST /api/jobs`

Create a queued job.

### `GET /api/jobs`

List recent jobs from `.system/jobs/`.

### `POST /api/jobs/run-next`

Process the next pending job immediately.

### `POST /api/sources/upload`

Upload a file into `raw/sources/`.

### `GET /api/status`

Fetch dashboard summary data:

- page counts
- overview theme
- recent log headings
- pending raw sources
- recent jobs

## Operational Notes

- `codex exec` is invoked with `--skip-git-repo-check` because this repo does not need to be a Git repository.
- Jobs are persisted as JSON files under `.system/jobs/`.
- The worker auto-enqueues ingestion jobs for any source file that has not yet been referenced in a `wiki/sources/*.md` page frontmatter `source_files` list.
- The worker auto-enqueues lint jobs based on `LINT_CRON`.
- Direct agent execution and queued execution both use the same prompt-building and Codex runner code in `lib/`.

## Verification

These commands currently pass:

```bash
npm run lint
npm run build
npm run worker:once
```

## Core Rule

The value of this system depends on one discipline:

- users upload to `raw/`
- the agent curates into `wiki/`
- queries read `wiki/index.md` first
- durable answers are saved back into `wiki/syntheses/`

That keeps the product understandable, inspectable, and accumulative instead of turning it into a stateless chatbot.

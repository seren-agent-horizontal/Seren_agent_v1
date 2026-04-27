# Contributing

Thanks for your interest in contributing!

## What You Can Contribute

- **Documentation** — Improve or expand the [docs/](docs/) directory
- **MCP Server** — Enhance the exploration MCP server in [mcp-server/](mcp-server/)
- **Analysis** — Write-ups, architecture diagrams, or annotated walkthroughs
- **Tooling** — Scripts or tools that aid in studying the source code
- **Bug fixes** — Fix issues in the MCP server or supporting infrastructure
- **Framework enhancements** — Improvements to the core agent framework

## Getting Started

### Prerequisites

- **Node.js** 18+
- **Bun** 1.1+
- **Git**

### Setup

```bash
git clone <repo-url>
cd <repo-name>
npm install
```

### Build & Type Check

```bash
npm run build          # Build the bundle
npm run lint           # Biome lint
npm run typecheck      # TypeScript type check
```

### MCP Server Development

```bash
cd mcp-server
npm install
npm run dev    # Run with tsx (no build step)
npm run build  # Compile to dist/
```

## Code Style

- TypeScript with strict mode
- ES modules
- 2-space indentation
- Descriptive variable names, minimal comments

## Submitting Changes

1. Fork the repository
2. Create a feature branch (`git checkout -b my-feature`)
3. Make your changes
4. Commit with a clear message
5. Push and open a pull request

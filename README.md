# Seren Agent v1

[![Workspace](https://img.shields.io/badge/workspace-multi--project-0f766e)](#repository-layout)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%2B-3178C6?logo=typescript&logoColor=white)](#project-roles)
[![Node.js](https://img.shields.io/badge/Node.js-runtime-339933?logo=node.js&logoColor=white)](#quick-start)
[![License](https://img.shields.io/badge/license-see%20LICENSE-444444)](LICENSE)

`Seren Agent v1` is a consolidated workspace for three cooperating products:

- a CLI and web agent framework
- a wiki control plane for ingestion and knowledge operations
- an MCP-facing structured knowledge runtime

This repository is best treated as a top-level launcher and backup snapshot. The real implementation lives in the subprojects below, each with its own scripts, runtime assumptions, and documentation.

## Highlights

- `seren-framework/` contains the agent shell, core runtime, and packaging flow
- `my-wiki/` provides the Next.js control plane for source upload, jobs, and wiki management
- `new-seren-wiki-mcp/` exposes the structured knowledge runtime through MCP
- `release/` stores packaged artifacts for local distribution
- `home-seren/` contains generated local skill and workspace support files

## Repository Layout

```text
.
├── home-seren/
├── my-wiki/
├── new-seren-wiki-mcp/
├── release/
├── seren-framework/
├── .gitignore
├── LICENSE
└── README.md
```

## Quick Start

There is no single root-level app. Work inside the subproject you want to run.

### Agent Framework

```bash
cd seren-framework
npm install
npm run build
```

### Wiki Control Plane

```bash
cd my-wiki
npm install
npm run dev
```

In another terminal:

```bash
cd my-wiki
npm run worker
```

### MCP Knowledge Runtime

```bash
cd new-seren-wiki-mcp
npm install
npm run build
npm run start:mcp
```

## Project Roles

### `seren-framework`

The main agent shell. It contains the framework runtime, CLI behavior, web-facing pieces, and build/package tooling.

### `my-wiki`

The operator-facing knowledge system. It handles source upload, ingestion jobs, querying, and the persistent wiki layer.

### `new-seren-wiki-mcp`

The structured retrieval runtime. It packages the knowledge layer behind MCP so the agent can consume it through a stable interface.

## Recommended Entry Points

If you are new to this workspace, start with the subproject documentation:

1. [seren-framework/README.md](seren-framework/README.md)
2. [my-wiki/README.md](my-wiki/README.md)
3. [new-seren-wiki-mcp/README.md](new-seren-wiki-mcp/README.md)

## Working Notes

- This repository contains multiple independent Node.js and TypeScript projects.
- `node_modules/`, build output, local env files, and similar generated artifacts are ignored.
- `release/` is intentionally versioned because it contains distributable archives and checksums.
- If you only need one subsystem, work inside that directory rather than the repository root.

## Documentation

- [LICENSE](LICENSE)
- [seren-framework/README.md](seren-framework/README.md)
- [my-wiki/README.md](my-wiki/README.md)
- [new-seren-wiki-mcp/README.md](new-seren-wiki-mcp/README.md)


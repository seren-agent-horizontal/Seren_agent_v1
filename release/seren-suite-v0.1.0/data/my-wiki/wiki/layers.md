---
title: "Knowledge Base Layers"
type: maintenance
status: active
created: 2026-04-27
updated: 2026-04-27
tags: ["architecture", "layers", "knowledge-base"]
source_files: []
related_pages:
  - ./README.md
  - ./index.md
  - ./overview.md
---

# Knowledge Base Layers

This wiki is organized into five persistent layers.

## 1. Raw Layer

- Path: `../raw/`
- Contents:
  - `sources/`
  - `project-docs/`
  - `screenshots/`
  - `charts/`
  - `conversations/`
  - `code-snippets/`
  - `assets/`

## 2. Retrieval Layer

- Path: `./retrieval/`
- Contents:
  - `chunks/`
  - `metadata/`

## 3. Graph Layer

- Path: `./graph/`
- Contents:
  - `concepts/`
  - `entities/`
  - `domains/`
  - `evidence/`
  - `projects/`
  - `skills/`

## 4. Engineering Assets Layer

- Path: `./engineering-assets/`
- Contents:
  - `source-summaries/`
  - `projects/`
  - `project-logs/`
  - `decisions/`
  - `outputs/`
  - `closeouts/`
  - `syntheses/`
  - `maintenance/`

## 5. Skills Layer

- Path: `./skills/`
- Contents:
  - `projects/`
  - `manual/`
  - `generated/`

## Notes

- New turn artifacts should be written under `engineering-assets/projects/<project>/turns/`.
- Reusable syntheses should be written under `engineering-assets/syntheses/`.
- Generated project skills should be written both to Seren skill runtime storage and to `skills/projects/<project>/generated/`.

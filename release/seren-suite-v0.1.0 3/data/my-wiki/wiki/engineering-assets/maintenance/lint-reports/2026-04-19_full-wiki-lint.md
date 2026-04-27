---
title: "Full Wiki Lint Report"
type: maintenance
status: active
created: 2026-04-19
updated: 2026-04-19
tags: ["lint", "maintenance", "wiki-audit"]
source_files: []
related_pages:
  - ../../index.md
  - ../../log.md
  - ../../open-questions.md
  - ../../overview.md
  - ../../engineering-assets/syntheses/2026-04-20_international-trade-product-system.md
  - ../../engineering-assets/syntheses/2026-04-20_transformer-meaning.md
---

# Full Wiki Lint Report

## Scope

- Target directories: entire `wiki/` tree, including maintenance scaffolding and syntheses
- Target themes: contradictions, stale conclusions, orphan pages, missing promotions, unresolved questions
- Date performed: 2026-04-19

## Key Findings

### Contradictions

- High: Several pages and index entries are dated `2026-04-20`, but the workspace date for this lint pass is `2026-04-19`. This creates future-dated metadata and a temporally inconsistent maintenance trail.
- High: [../../engineering-assets/syntheses/2026-04-20_transformer-meaning.md](../../engineering-assets/syntheses/2026-04-20_transformer-meaning.md) says the wiki theme, scope, and hypotheses are not set and that the index showed zero syntheses before that page. The current [../../overview.md](../../overview.md), [../../index.md](../../index.md), and [../../log.md](../../log.md) no longer support those statements.
- Medium: [../../index.md](../../index.md) previously duplicated synthesis pages under the `Maintenance` section, which conflicted with its category structure and obscured what counted as a maintenance page.

### Outdated Content

- High: [../../engineering-assets/syntheses/2026-04-20_transformer-meaning.md](../../engineering-assets/syntheses/2026-04-20_transformer-meaning.md) is now off-theme relative to the wiki's current international trade scope and remains unsupported by any ingested raw source.
- Medium: [../../engineering-assets/syntheses/2026-04-20_international-trade-product-system.md](../../engineering-assets/syntheses/2026-04-20_international-trade-product-system.md) is still useful, but its recommendations are strategy-level and not yet validated by source summaries. It should continue to be treated as provisional until trade materials are ingested.

### Orphan Pages

- Medium: The directory README files under `wiki/`, `wiki/graph/concepts/`, `wiki/graph/entities/`, `wiki/engineering-assets/source-summaries/`, `wiki/engineering-assets/syntheses/`, `wiki/engineering-assets/maintenance/`, and `wiki/engineering-assets/maintenance/lint-reports/` are not represented in [../../index.md](../../index.md). They function as scaffolding notes, but they are still effectively orphaned from the wiki's navigation layer.
- Medium: The transformer synthesis is structurally linked from the index, but topically orphaned from the current international trade knowledge graph because no other current page depends on it.

### Unpromoted Key Concepts

- High: Repeated trade concepts remain scattered across [../../overview.md](../../overview.md), [../../open-questions.md](../../open-questions.md), and [../../engineering-assets/syntheses/2026-04-20_international-trade-product-system.md](../../engineering-assets/syntheses/2026-04-20_international-trade-product-system.md) without dedicated concept pages. The clearest candidates are trade document consistency checking, inquiry and quotation support, and risk surfacing.
- Medium: The wiki repeatedly mentions a future structured data layer for customers, orders, documents, and tasks, but that idea has not been promoted into a concept page that defines when Markdown stops being sufficient.
- Low: No entity pages exist, but that is acceptable for now because no raw source material has been ingested yet.

### Questions Worth Tracking

- High: Should off-theme FAQ content such as the transformer synthesis stay in this wiki now that the repository is explicitly scoped to international trade?
- High: Which minimum concept pages should be created now, before source ingestion, to stabilize the vocabulary for future trade materials?
- Medium: How should future-dated metadata and log chronology be normalized without violating the append-only rule for `wiki/log.md`?

## Recommended Actions

- Priority: high. Decide whether to retain, supersede, or relocate the transformer synthesis, then update it so its evidence section matches the current wiki state.
- Priority: high. Create a small initial concept layer for trade document checking, inquiry and quotation support, and risk surfacing so recurring ideas stop living only in maintenance and synthesis pages.
- Priority: medium. Keep strategy pages explicitly provisional until raw trade materials are ingested into `raw/sources/` and summarized under `wiki/engineering-assets/source-summaries/`.
- Priority: medium. Decide whether README scaffolding pages should be indexed as maintenance assets or left intentionally unindexed.
- Priority: low. Normalize future-dated metadata on the next touch of affected pages and note the correction in future maintenance passes.

## Research Candidates

- Criteria for when an operational workflow deserves its own concept page before source ingestion
- Best navigation model for separating enduring domain knowledge from one-off FAQ answers

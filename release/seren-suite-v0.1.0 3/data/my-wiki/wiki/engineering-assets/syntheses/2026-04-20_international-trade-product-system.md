---
title: "International Trade Product System Adjustment"
type: synthesis
status: active
created: 2026-04-20
updated: 2026-04-20
tags: ["international-trade", "product-strategy", "workflow", "ui", "mvp"]
source_files: []
related_pages:
  - ../overview.md
  - ../index.md
  - ../open-questions.md
  - ../log.md
---

# International Trade Product System Adjustment

## Question

How should this repository and product be adjusted if it is meant to serve users across most international trade workflows?

## Conclusion

This product should stop presenting itself as a generic agent console and instead become an international trade workspace built on top of the wiki. The user-facing structure should revolve around customer, quotation, order, document, market, and risk workflows, while the agent and wiki remain the operational substrate underneath.

## Evidence Used

- [overview.md](../overview.md): Now sets the repository scope around international trade workflows rather than an unspecified research theme.
- [index.md](../index.md): Shows the current knowledge structure is still generic and needs to become easier to navigate for business users.
- [open-questions.md](../open-questions.md): Tracks unresolved product decisions that affect what the first focused MVP should be.

## Interpretation

The current repository is already strong as a persistent knowledge layer. What it lacks for international trade is domain framing, a business-facing information architecture, and UI patterns that expose operational objects instead of implementation details.

The recommended structural changes are:

- Reframe the product around customer, quotation, order, document, compliance, and risk use cases.
- Preserve `raw/` as the human upload layer and `wiki/` as the durable knowledge layer.
- Promote reusable trade outputs into syntheses, especially risk reviews, market briefs, and document-check results.
- Add business-facing navigation that organizes content by workflow instead of by internal agent mechanics.
- Introduce a knowledge network view so users can move visually between related customers, products, countries, documents, and conclusions.

The recommended domain objects are:

- Customers, suppliers, logistics providers, banks, ports, countries, and regulators as entities
- Incoterms, payment terms, compliance requirements, and recurring trade risks as concepts
- Emails, contracts, invoices, packing lists, bills of lading, reports, and SOPs as sources
- Order reviews, customer assessments, market summaries, document-check results, and weekly briefs as syntheses

The recommended near-term feature priorities are:

- Inquiry understanding and quotation support
- Contract and clause review
- Document consistency checks across trade files
- Country and market guidance
- Risk surfacing for counterparty, payment, logistics, and compliance concerns

## Uncertainties

- The first vertical MVP should be narrowed further rather than trying to cover every trade workflow immediately.
- This repository still lacks raw trade materials, so the domain model is strategic rather than evidence-backed from ingested operational sources.
- Markdown alone is not likely to be sufficient forever for order status, reminders, and field-level comparisons; a structured layer may be needed later.

## Next Actions

- Decide whether the first focused MVP is inquiry-plus-quotation or document-check-plus-risk-review.
- Add business-facing navigation and interaction patterns to the UI.
- Start ingesting real trade materials so the wiki structure can be validated against actual usage.
- Promote recurring trade concepts and entities into dedicated pages as soon as real sources arrive.

---
title: "Turn Artifact teacher-agent-platform"
type: "turn-artifact"
project: "teacher-agent-platform"
updated: "2026-04-27T06:00:23.520Z"
tags: ["turn-artifact", "project-log"]
---
## User Query
How should the MCP retrieval pretool be verified?
## Assistant Answer
Verify the harness pretool call, inspect runtime status, and confirm latency stays low.
## Referenced Files

- packages/seren-framework/src/query.ts
- packages/seren-wiki-mcp/apps/mcp-server/src/index.ts

## Diagram References

- rag-flow.png

## Confirmed Conclusions

- Harness pretool should run once per user turn.

## Traceable Sources

- wiki:projects/teacher-agent-platform/overview.md

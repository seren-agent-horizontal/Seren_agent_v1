"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AgentArea, AgentGate } from "@/components/agent-gate";
import { KnowledgeNetwork } from "@/components/knowledge-network";
import { WikiGraph, WikiPageRecord, WikiSummary } from "@/lib/types";

type ActionState = {
  loading: boolean;
  message: string;
  error: boolean;
};

const emptyAction: ActionState = { loading: false, message: "", error: false };

export function Dashboard({
  initialSummary,
  graph,
  pages
}: {
  initialSummary: WikiSummary;
  graph: WikiGraph;
  pages: WikiPageRecord[];
}) {
  const [summary, setSummary] = useState(initialSummary);
  const [question, setQuestion] = useState("");
  const [sourceFile, setSourceFile] = useState(initialSummary.pendingSources[0] ?? "");
  const [saveToSynthesis, setSaveToSynthesis] = useState(true);
  const [actionState, setActionState] = useState<ActionState>(emptyAction);
  const [activeArea, setActiveArea] = useState<AgentArea>("overview");
  const [spotlightArea, setSpotlightArea] = useState<AgentArea | null>(null);

  async function refresh() {
    const response = await fetch("/api/status");
    const data = (await response.json()) as WikiSummary;
    setSummary(data);
    if (!sourceFile && data.pendingSources[0]) {
      setSourceFile(data.pendingSources[0]);
    }
  }

  useEffect(() => {
    const timer = setInterval(() => {
      void refresh();
    }, 10000);

    return () => clearInterval(timer);
  }, [sourceFile]);

  async function runAction(run: () => Promise<string>) {
    setActionState({ loading: true, message: "", error: false });

    try {
      const message = await run();
      setActionState({ loading: false, message, error: false });
      await refresh();
    } catch (error) {
      setActionState({
        loading: false,
        message: error instanceof Error ? error.message : String(error),
        error: true
      });
    }
  }

  async function queueJob(type: "ingest" | "query" | "lint", payload: Record<string, unknown>) {
    const response = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, payload })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error ?? "Failed to create job");
    }
    return `Queued ${type} job ${data.id}`;
  }

  async function runDirect(mode: "ingest" | "query" | "lint", payload: Record<string, unknown>) {
    const response = await fetch("/api/agent/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode, payload })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error ?? "Agent call failed");
    }
    return data.lastMessage || data.stdout || "Agent finished with no message";
  }

  async function uploadSource(file: File) {
    const formData = new FormData();
    formData.set("file", file);
    const response = await fetch("/api/sources/upload", {
      method: "POST",
      body: formData
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error ?? "Upload failed");
    }
    await refresh();
    return `Uploaded ${data.sourceFile}`;
  }

  const latestJob = summary.recentJobs[0];

  function openArea(area: AgentArea) {
    setActiveArea(area);
    setSpotlightArea(area);

    const element = document.getElementById(`agent-${area}`);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });

    if (area === "query") {
      document.getElementById("question")?.focus();
    }

    if (area === "sources") {
      document.getElementById("sourceFile")?.focus();
    }

    window.setTimeout(() => {
      setSpotlightArea((current) => (current === area ? null : current));
    }, 2200);
  }

  return (
    <div className="page-shell page-shell-apple">
      <section
        className={`apple-hero guided-section${spotlightArea === "overview" ? " spotlight" : ""}`}
        id="agent-overview"
        onFocusCapture={() => setActiveArea("overview")}
        onMouseEnter={() => setActiveArea("overview")}
      >
        <p className="apple-kicker">Knowledge system</p>
        <h1 className="apple-title">A simpler way to run your wiki agent.</h1>
        <p className="apple-subtitle">
          Upload source material, ingest it with Codex under <span className="mono">CLAUDE.md</span>,
          then ask grounded questions against the wiki.
        </p>

        <div className="apple-hero-actions">
          <label className="apple-button apple-button-primary">
            Add source
            <input
              hidden
              type="file"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) {
                  return;
                }

                void runAction(async () => await uploadSource(file));
                event.target.value = "";
              }}
            />
          </label>
          <button
            className="apple-button apple-button-secondary"
            disabled={actionState.loading || !sourceFile}
            onClick={() => void runAction(async () => await runDirect("ingest", { sourceFile }))}
          >
            Ingest next source
          </button>
          <button
            className="apple-button apple-button-secondary"
            disabled={actionState.loading}
            onClick={() => void runAction(async () => await runDirect("lint", {}))}
          >
            Review wiki
          </button>
        </div>

        <div className="apple-metrics">
          <div className="apple-metric">
            <span>Sources</span>
            <strong>{summary.counts.sources}</strong>
          </div>
          <div className="apple-metric">
            <span>Concepts</span>
            <strong>{summary.counts.concepts}</strong>
          </div>
          <div className="apple-metric">
            <span>Entities</span>
            <strong>{summary.counts.entities}</strong>
          </div>
          <div className="apple-metric">
            <span>Syntheses</span>
            <strong>{summary.counts.syntheses}</strong>
          </div>
        </div>
      </section>

      <section className="apple-overview-card">
        <div>
          <p className="apple-section-kicker">Current scope</p>
          <h2 className="apple-section-title">{summary.overviewTheme}</h2>
          <p className="apple-copy">
            {summary.overviewTheme === "Not set"
              ? "Set wiki/overview.md before you ingest seriously. That page controls scope, naming, and synthesis quality."
              : "The system will keep new summaries, concepts, entities, and syntheses aligned to this theme."}
          </p>
        </div>
        <div className="apple-overview-side">
          <p className="apple-small-label">Pending sources</p>
          <strong className="apple-big-number">{summary.pendingSources.length}</strong>
          <p className="apple-copy">
            {summary.pendingSources.length
              ? "Ready for ingestion."
              : "No un-ingested source files detected."}
          </p>
        </div>
      </section>

      {actionState.message ? (
        <div className={`status apple-status${actionState.error ? " error" : ""}`}>{actionState.message}</div>
      ) : null}

      <section className="apple-main-grid">
        <article
          className={`apple-card apple-card-large guided-section${spotlightArea === "sources" ? " spotlight" : ""}`}
          id="agent-sources"
          onFocusCapture={() => setActiveArea("sources")}
          onMouseEnter={() => setActiveArea("sources")}
        >
          <p className="apple-section-kicker">Step 1</p>
          <h2 className="apple-section-title">Bring knowledge in.</h2>
          <p className="apple-copy">
            Upload a source and ingest one file at a time. The agent will write into the wiki, not into
            raw storage.
          </p>

          <div className="form-grid">
            <div>
              <label className="label apple-label" htmlFor="sourceFile">
                Next source file
              </label>
              <select
                id="sourceFile"
                className="select apple-input"
                value={sourceFile}
                onChange={(event) => setSourceFile(event.target.value)}
              >
                {summary.pendingSources.length ? (
                  summary.pendingSources.map((item) => (
                    <option value={item} key={item}>
                      {item}
                    </option>
                  ))
                ) : (
                  <option value="">No pending source files</option>
                )}
              </select>
            </div>

            <div className="apple-action-row">
              <button
                className="apple-button apple-button-primary"
                disabled={actionState.loading || !sourceFile}
                onClick={() => void runAction(async () => await runDirect("ingest", { sourceFile }))}
              >
                Run now
              </button>
              <button
                className="apple-button apple-button-secondary"
                disabled={actionState.loading || !sourceFile}
                onClick={() => void runAction(async () => await queueJob("ingest", { sourceFile }))}
              >
                Queue
              </button>
            </div>
          </div>
        </article>

        <article
          className={`apple-card apple-card-large guided-section${spotlightArea === "query" ? " spotlight" : ""}`}
          id="agent-query"
          onFocusCapture={() => setActiveArea("query")}
          onMouseEnter={() => setActiveArea("query")}
        >
          <p className="apple-section-kicker">Step 2</p>
          <h2 className="apple-section-title">Ask the wiki.</h2>
          <p className="apple-copy">
            Queries start from <span className="mono">wiki/index.md</span> and answer from curated wiki pages,
            not raw conversation memory.
          </p>

          <div className="form-grid">
            <div>
              <label className="label apple-label" htmlFor="question">
                Question
              </label>
              <textarea
                id="question"
                className="textarea apple-input apple-textarea"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="What are the strongest conclusions in the current wiki?"
              />
            </div>

            <label className="apple-toggle">
              <input
                checked={saveToSynthesis}
                onChange={(event) => setSaveToSynthesis(event.target.checked)}
                type="checkbox"
              />
              <span>Save reusable result to synthesis</span>
            </label>

            <div className="apple-action-row">
              <button
                className="apple-button apple-button-primary"
                disabled={actionState.loading || !question.trim()}
                onClick={() =>
                  void runAction(async () =>
                    await runDirect("query", {
                      question,
                      saveToSynthesis
                    })
                  )
                }
              >
                Ask now
              </button>
              <button
                className="apple-button apple-button-secondary"
                disabled={actionState.loading || !question.trim()}
                onClick={() =>
                  void runAction(async () =>
                    await queueJob("query", {
                      question,
                      saveToSynthesis
                    })
                  )
                }
              >
                Queue
              </button>
            </div>
          </div>
        </article>
      </section>

      <section className="apple-secondary-grid">
        <article
          className={`apple-card guided-section${spotlightArea === "status" ? " spotlight" : ""}`}
          id="agent-status"
          onFocusCapture={() => setActiveArea("status")}
          onMouseEnter={() => setActiveArea("status")}
        >
          <p className="apple-section-kicker">Activity</p>
          <h2 className="apple-section-title">System status</h2>
          <div className="apple-list">
            <div className="apple-list-row">
              <span>Latest job</span>
              <strong>{latestJob ? latestJob.type : "None yet"}</strong>
            </div>
            <div className="apple-list-row">
              <span>Job status</span>
              <strong>{latestJob ? latestJob.status : "Idle"}</strong>
            </div>
            <div className="apple-list-row">
              <span>Recent log</span>
              <strong className="apple-log-head">{summary.recentLogHeadings[0] ?? "No log entries yet"}</strong>
            </div>
          </div>
        </article>

        <article className="apple-card">
          <p className="apple-section-kicker">Pending files</p>
          <h2 className="apple-section-title">Source inbox</h2>
          <div className="apple-chip-list">
            {summary.pendingSources.length ? (
              summary.pendingSources.map((item) => (
                <span className="apple-chip mono" key={item}>
                  {item}
                </span>
              ))
            ) : (
              <span className="apple-chip">Everything is ingested.</span>
            )}
          </div>
        </article>
      </section>

      <section
        className={`apple-card guided-section${spotlightArea === "network" ? " spotlight" : ""}`}
        id="agent-network"
        onFocusCapture={() => setActiveArea("network")}
        onMouseEnter={() => setActiveArea("network")}
      >
        <div className="section-head">
          <div>
            <p className="apple-section-kicker">Visual navigation</p>
            <h2 className="apple-section-title">Knowledge network</h2>
            <p className="apple-copy">
              Explore connected wiki pages visually, then jump into the page that holds the detail.
            </p>
          </div>
          <Link className="apple-button apple-button-secondary" href="/wiki">
            Open full explorer
          </Link>
        </div>
        <KnowledgeNetwork graph={graph} pages={pages} />
      </section>

      <details className="apple-advanced">
        <summary>Advanced controls</summary>
        <div className="apple-advanced-grid">
          <article className="apple-card">
            <h2 className="apple-section-title">Operations</h2>
            <div className="apple-action-row">
              <button
                className="apple-button apple-button-secondary"
                disabled={actionState.loading}
                onClick={() => void runAction(async () => await queueJob("lint", {}))}
              >
                Queue lint
              </button>
              <button
                className="apple-button apple-button-secondary"
                disabled={actionState.loading}
                onClick={() =>
                  void runAction(async () => {
                    const response = await fetch("/api/jobs/run-next", { method: "POST" });
                    const data = await response.json();
                    if (!response.ok) {
                      throw new Error(data.error ?? "Worker trigger failed");
                    }
                    return data.status === "idle"
                      ? "No pending jobs."
                      : data.result || data.error || `Processed ${data.id}`;
                  })
                }
              >
                Process next job
              </button>
            </div>
            <p className="apple-copy">
              For continuous processing, run <span className="mono">npm run worker</span> in a separate terminal.
            </p>
          </article>

        </div>
      </details>

      <AgentGate activeArea={activeArea} busy={actionState.loading} onNavigate={openArea} />
    </div>
  );
}

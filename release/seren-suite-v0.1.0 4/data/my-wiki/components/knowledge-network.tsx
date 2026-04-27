"use client";

import { CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { WikiGraph, WikiPageRecord } from "@/lib/types";

type Point = { x: number; y: number; z: number };

function initialPositions(nodes: WikiGraph["nodes"], width: number, height: number) {
  const centerX = width / 2;
  const centerY = height / 2;
  const radiusX = Math.max(120, width * 0.3);
  const radiusY = Math.max(96, height * 0.28);

  return nodes.reduce<Record<string, Point>>((acc, node, index) => {
    const angle = (index / Math.max(nodes.length, 1)) * Math.PI * 2;
    const depth = ((Math.sin(angle * 1.7) + 1) / 2) * 0.9 + 0.35;
    acc[node.id] = {
      x: centerX + Math.cos(angle) * radiusX,
      y: centerY + Math.sin(angle) * radiusY,
      z: Number(depth.toFixed(2))
    };
    return acc;
  }, {});
}

function nodeTone(type: WikiPageRecord["type"]) {
  if (type === "synthesis") {
    return "network-node synthesis";
  }

  if (type === "maintenance") {
    return "network-node maintenance";
  }

  if (type === "concept") {
    return "network-node concept";
  }

  if (type === "entity") {
    return "network-node entity";
  }

  if (type === "source") {
    return "network-node source";
  }

  return "network-node";
}

export function KnowledgeNetwork({
  graph,
  pages,
  initialSelectedId
}: {
  graph: WikiGraph;
  pages: WikiPageRecord[];
  initialSelectedId?: string;
}) {
  const [canvasSize, setCanvasSize] = useState({ width: 840, height: 540 });
  const [selectedId, setSelectedId] = useState(initialSelectedId ?? "");
  const [positions, setPositions] = useState<Record<string, Point>>(() => initialPositions(graph.nodes, 840, 540));
  const [draggingId, setDraggingId] = useState("");
  const [activeFilter, setActiveFilter] = useState<WikiPageRecord["type"] | "all">("all");
  const dragOffset = useRef({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    function updateSize() {
      const currentCanvas = canvasRef.current;
      if (!currentCanvas) {
        return;
      }

      const bounds = currentCanvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(bounds.width));
      const nextHeight = Math.max(1, Math.round(bounds.height));

      setCanvasSize((current) => {
        if (current.width === nextWidth && current.height === nextHeight) {
          return current;
        }
        return { width: nextWidth, height: nextHeight };
      });

      if (!initializedRef.current) {
        setPositions(initialPositions(graph.nodes, nextWidth, nextHeight));
        initializedRef.current = true;
      }
    }

    updateSize();

    const observer = new ResizeObserver(() => {
      updateSize();
    });

    observer.observe(canvas);
    return () => observer.disconnect();
  }, [graph.nodes]);

  useEffect(() => {
    if (!draggingId) {
      return;
    }

    function handlePointerMove(event: PointerEvent) {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const bounds = canvas.getBoundingClientRect();
      setPositions((current) => ({
        ...current,
        [draggingId]: {
          x: Math.min(Math.max(event.clientX - bounds.left - dragOffset.current.x, 48), canvasSize.width - 48),
          y: Math.min(Math.max(event.clientY - bounds.top - dragOffset.current.y, 48), canvasSize.height - 48),
          z: current[draggingId]?.z ?? 1
        }
      }));
    }

    function handlePointerUp() {
      setDraggingId("");
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [draggingId]);

  const visibleNodes = graph.nodes.filter((node) => activeFilter === "all" || node.type === activeFilter);
  const visibleIds = new Set(visibleNodes.map((node) => node.id));
  const visibleEdges = graph.edges.filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target));
  const selectedPage = pages.find((page) => page.id === selectedId) ?? null;
  const connectedIds = new Set(
    graph.edges.flatMap((edge) => {
      if (edge.source === selectedId) {
        return [edge.target];
      }

      if (edge.target === selectedId) {
        return [edge.source];
      }

      return [];
    })
  );
  const selectedPoint = selectedId ? positions[selectedId] : null;
  const orderedNodes = useMemo(
    () =>
      [...visibleNodes].sort((left, right) => {
        const leftDepth = positions[left.id]?.z ?? 1;
        const rightDepth = positions[right.id]?.z ?? 1;
        return leftDepth - rightDepth;
      }),
    [positions, visibleNodes]
  );

  return (
    <div className="knowledge-layout">
      <div className="knowledge-toolbar">
        <div className="apple-chip-list">
          {(["all", "maintenance", "synthesis", "concept", "entity", "source"] as const).map((item) => (
            <button
              className={`apple-chip filter-chip${activeFilter === item ? " active" : ""}`}
              key={item}
              onClick={() => setActiveFilter(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
        <p className="apple-copy network-copy">
          Drag the star nodes to reorganize the constellation. Details stay hidden until you select one.
        </p>
      </div>

      <div className="knowledge-grid">
        <div className="network-canvas" ref={canvasRef}>
          <div className="network-starfield" aria-hidden="true" />
          <svg className="network-lines" width={canvasSize.width} height={canvasSize.height}>
            {visibleEdges.map((edge) => {
              const source = positions[edge.source];
              const target = positions[edge.target];
              if (!source || !target) {
                return null;
              }

              return (
                <line
                  key={edge.id}
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  style={{
                    opacity: ((source.z + target.z) / 2) * 0.45
                  }}
                  className={selectedId && (edge.source === selectedId || edge.target === selectedId) ? "active" : ""}
                />
              );
            })}
          </svg>

          {orderedNodes.map((node) => {
            const point = positions[node.id];
            if (!point) {
              return null;
            }

            const scale = 0.7 + point.z * 0.42;
            const style: CSSProperties = {
              left: point.x,
              top: point.y,
              width: `${34 + point.z * 18}px`,
              height: `${34 + point.z * 18}px`,
              transform: `translate(-50%, -50%) scale(${scale})`,
              zIndex: Math.round(point.z * 100)
            };

            return (
              <button
                className={`${nodeTone(node.type)}${selectedId === node.id ? " selected" : ""}${
                  connectedIds.has(node.id) ? " connected" : ""
                }`}
                aria-label={node.label}
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                onPointerDown={(event) => {
                  const bounds = event.currentTarget.getBoundingClientRect();
                  dragOffset.current = {
                    x: event.clientX - bounds.left,
                    y: event.clientY - bounds.top
                  };
                  setSelectedId(node.id);
                  setDraggingId(node.id);
                }}
                style={style}
                type="button"
              />
            );
          })}

          {selectedPage && selectedPoint ? (
            <div
              className="network-tooltip"
              style={{
                left: `min(calc(100% - 220px), max(24px, ${selectedPoint.x + 28}px))`,
                top: `max(16px, ${selectedPoint.y - 44}px)`
              }}
            >
              <span className="network-tooltip-kicker">{selectedPage.type}</span>
              <strong>{selectedPage.title}</strong>
            </div>
          ) : null}
        </div>

        <aside className="apple-card network-panel">
          {selectedPage ? (
            <>
              <p className="apple-section-kicker">{selectedPage.type}</p>
              <h2 className="apple-section-title">{selectedPage.title}</h2>
              <p className="apple-copy">{selectedPage.excerpt}</p>

              <div className="network-meta">
                <div className="apple-list-row">
                  <span>Updated</span>
                  <strong>{selectedPage.updated || "Unknown"}</strong>
                </div>
                <div className="apple-list-row">
                  <span>Path</span>
                  <strong className="mono">{selectedPage.repoPath}</strong>
                </div>
              </div>

              <div className="apple-action-row">
                <a className="apple-button apple-button-primary" href={selectedPage.href}>
                  Open page
                </a>
                <button
                  className="apple-button apple-button-secondary"
                  onClick={() => setActiveFilter("all")}
                  type="button"
                >
                  Show all
                </button>
              </div>

              <div className="network-related">
                <p className="apple-small-label">Related pages</p>
                <div className="apple-chip-list">
                  {selectedPage.relatedPages.length ? (
                    selectedPage.relatedPages.map((item) => {
                      const page = pages.find((candidate) => candidate.wikiPath === item);
                      if (!page) {
                        return null;
                      }

                      return (
                        <button
                          className="apple-chip related-chip"
                          key={item}
                          onClick={() => setSelectedId(page.id)}
                          type="button"
                        >
                          {page.title}
                        </button>
                      );
                    })
                  ) : (
                    <span className="apple-chip">No linked pages</span>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="network-empty">
              <p className="apple-section-kicker">No node selected</p>
              <h2 className="apple-section-title">Choose a point in the network.</h2>
              <p className="apple-copy">
                The graph stays quiet until you click a node. Then the page summary, links, and navigation
                actions appear here.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

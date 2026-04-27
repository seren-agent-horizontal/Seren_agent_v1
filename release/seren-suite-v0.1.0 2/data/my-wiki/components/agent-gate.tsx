"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

export type AgentArea = "overview" | "sources" | "query" | "status" | "network";
type AgentMode = "idle" | "speak" | "point" | "operate";
type PetState =
  | "spawn"
  | "idle"
  | "observe"
  | "engage"
  | "wander"
  | "rest"
  | "sleep"
  | "dragging"
  | "recover"
  | "suppressed";
type Emotion = "calm" | "curious" | "delighted" | "sleepy" | "startled" | "annoyed";
type Point = { x: number; y: number };

const labels: Record<AgentArea, string> = {
  overview: "Overview",
  sources: "Sources",
  query: "Ask",
  status: "Status",
  network: "Network"
};

const anchorMap: Record<AgentArea, Point> = {
  overview: { x: 50, y: 82 },
  sources: { x: 28, y: 80 },
  query: { x: 74, y: 82 },
  status: { x: 26, y: 74 },
  network: { x: 68, y: 72 }
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getMode(activeArea: AgentArea, busy: boolean): AgentMode {
  if (busy) {
    return "operate";
  }

  if (activeArea === "network" || activeArea === "sources" || activeArea === "query") {
    return "point";
  }

  if (activeArea === "status") {
    return "speak";
  }

  return "idle";
}

function getMessage(activeArea: AgentArea, busy: boolean, petState: PetState) {
  if (busy) {
    return "I am working through the current action.";
  }

  if (petState === "sleep") {
    return "Quiet mode. Move the pointer or tap me to wake me up.";
  }

  if (petState === "dragging") {
    return "Direct manipulation active.";
  }

  if (activeArea === "sources") {
    return "I can guide you to upload and ingest material.";
  }

  if (activeArea === "query") {
    return "I can bring you to the asking surface.";
  }

  if (activeArea === "network") {
    return "I can point into the knowledge network.";
  }

  if (activeArea === "status") {
    return "I can surface the current system posture.";
  }

  return "The gate stays open. Choose where I should lead.";
}

export function AgentGate({
  activeArea,
  busy,
  onNavigate
}: {
  activeArea: AgentArea;
  busy: boolean;
  onNavigate: (area: AgentArea) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [petState, setPetState] = useState<PetState>("spawn");
  const [emotion, setEmotion] = useState<Emotion>("curious");
  const [position, setPosition] = useState<Point>(anchorMap[activeArea]);
  const [eyeOffset, setEyeOffset] = useState<Point>({ x: 0, y: 0 });
  const [pointerPosition, setPointerPosition] = useState<Point>({ x: 50, y: 50 });
  const [pointerVisible, setPointerVisible] = useState(false);
  const [blink, setBlink] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [lastInteraction, setLastInteraction] = useState(() => Date.now());
  const stageRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const dragPointerId = useRef<number | null>(null);
  const dragOffset = useRef<Point>({ x: 0, y: 0 });

  const mode = useMemo(() => getMode(activeArea, busy), [activeArea, busy]);
  const message = useMemo(() => getMessage(activeArea, busy, petState), [activeArea, busy, petState]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 140);
    }, 1800 + Math.random() * 2200);

    return () => window.clearTimeout(timer);
  }, [blink, petState]);

  useEffect(() => {
    if (!expanded || isDraggingRef.current) {
      return;
    }

    const nextAnchor = anchorMap[activeArea];
    setPosition((current) => ({
      x: current.x + (nextAnchor.x - current.x) * 0.24,
      y: current.y + (nextAnchor.y - current.y) * 0.24
    }));

    if (!busy && petState !== "sleep") {
      setPetState("observe");
      setEmotion("curious");
    }
  }, [activeArea, busy, expanded, petState]);

  useEffect(() => {
    if (busy) {
      setPetState("observe");
      setEmotion("curious");
      return;
    }

    if (petState === "suppressed") {
      setPetState("recover");
      setEmotion("startled");
    }
  }, [busy, petState]);

  useEffect(() => {
    function handleVisibility() {
      if (document.hidden) {
        setPetState("suppressed");
        setEmotion("sleepy");
      } else {
        setPetState("recover");
        setEmotion("curious");
        setLastInteraction(Date.now());
      }
    }

    function handleWindowBlur() {
      setPetState("suppressed");
      setEmotion("sleepy");
    }

    function handleWindowFocus() {
      setPetState("recover");
      setEmotion("curious");
      setLastInteraction(Date.now());
    }

    function handleScroll() {
      if (!expanded || isDraggingRef.current) {
        return;
      }

      setPetState("observe");
      setEmotion("startled");
      setLastInteraction(Date.now());
    }

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [expanded]);

  useEffect(() => {
    function handleMove(event: MouseEvent) {
      const stage = stageRef.current;
      if (!stage || !expanded || isDraggingRef.current) {
        return;
      }

      const bounds = stage.getBoundingClientRect();
      const x = clamp(((event.clientX - bounds.left) / bounds.width) * 100, 8, 92);
      const y = clamp(((event.clientY - bounds.top) / bounds.height) * 100, 16, 92);
      const currentPointer = { x, y };
      setPointerPosition(currentPointer);
      setPointerVisible(
        event.clientX >= bounds.left &&
          event.clientX <= bounds.right &&
          event.clientY >= bounds.top &&
          event.clientY <= bounds.bottom
      );
      setLastInteraction(Date.now());

      const target = pointerVisible ? currentPointer : anchorMap[activeArea];
      const dx = target.x - position.x;
      const dy = target.y - position.y;

      setEyeOffset({
        x: clamp(dx * 0.12, -5, 5),
        y: clamp(dy * 0.12, -4, 4)
      });

      if (pointerVisible || Math.abs(dx) < 26) {
        setPetState("observe");
        setEmotion("curious");
        setPosition((current) => ({
          x: current.x + (target.x - current.x) * 0.08,
          y: current.y + (target.y - current.y) * 0.08
        }));
      }
    }

    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, [activeArea, expanded, pointerVisible, position.x, position.y]);

  useEffect(() => {
    if (!expanded || isDraggingRef.current) {
      return;
    }

    const timer = window.setInterval(() => {
      const idleMs = Date.now() - lastInteraction;

      if (idleMs > 26000) {
        setPetState("sleep");
        setEmotion("sleepy");
        setEyeOffset({ x: 0, y: 0 });
        return;
      }

      if (idleMs > 14000) {
        setPetState("rest");
        setEmotion("sleepy");
        return;
      }

      if (idleMs > 6000) {
        const anchor = anchorMap[activeArea];
        setPetState("wander");
        setEmotion("curious");
        setPosition({
          x: clamp(anchor.x + (Math.random() * 18 - 9), 14, 86),
          y: clamp(anchor.y + (Math.random() * 14 - 7), 22, 90)
        });
      }
    }, 2400);

    return () => window.clearInterval(timer);
  }, [activeArea, expanded, lastInteraction]);

  useEffect(() => {
    if (petState === "sleep" || petState === "suppressed" || petState === "dragging") {
      return;
    }

    const timer = window.setTimeout(() => {
      if (petState === "spawn" || petState === "recover" || petState === "engage" || petState === "wander") {
        setPetState("idle");
        if (emotion !== "annoyed") {
          setEmotion("calm");
        }
      }

      if (petState === "observe" || petState === "rest") {
        setPetState("idle");
      }
    }, petState === "wander" ? 1800 : 1200);

    return () => window.clearTimeout(timer);
  }, [emotion, petState]);

  function wake() {
    setPetState("recover");
    setEmotion("startled");
    setLastInteraction(Date.now());
  }

  return (
    <div className={`floating-agent mode-${mode}${expanded ? " expanded" : " collapsed"}`}>
      <button
        aria-label={expanded ? "Collapse helper" : "Open helper"}
        className="floating-agent-toggle"
        onClick={() => setExpanded((current) => !current)}
        type="button"
      >
        <span className="floating-agent-dot" />
        <span>{expanded ? "Hide guide" : "Open guide"}</span>
      </button>

      <div className="floating-agent-shell">
        <div className="floating-agent-body" ref={stageRef}>
          <div className="floating-agent-bubble">
            <p>{message}</p>
          </div>

          <div
            aria-hidden="true"
            className={`floating-agent-avatar state-${petState} emotion-${emotion}${blink ? " blink" : ""}${
              pointerVisible ? " tracking" : ""
            }`}
            onClick={() => {
              if (petState === "sleep") {
                wake();
                return;
              }

              const nextTapCount = tapCount + 1;
              setTapCount(nextTapCount);
              setPetState("engage");
              setEmotion(nextTapCount >= 3 ? "annoyed" : "delighted");
              setLastInteraction(Date.now());
              window.setTimeout(() => setTapCount(0), 1800);
            }}
            onPointerDown={(event) => {
              const stage = stageRef.current;
              const avatar = event.currentTarget;
              if (!stage) {
                return;
              }

              const stageBounds = stage.getBoundingClientRect();
              const avatarBounds = avatar.getBoundingClientRect();
              isDraggingRef.current = true;
              dragPointerId.current = event.pointerId;
              dragOffset.current = {
                x: event.clientX - avatarBounds.left,
                y: event.clientY - avatarBounds.top
              };
              setPetState("dragging");
              setEmotion("startled");
              setLastInteraction(Date.now());
              avatar.setPointerCapture(event.pointerId);

              const handleMove = (moveEvent: PointerEvent) => {
                if (dragPointerId.current !== moveEvent.pointerId) {
                  return;
                }

                setPosition({
                  x: clamp(
                    ((moveEvent.clientX - stageBounds.left - dragOffset.current.x + avatarBounds.width / 2) /
                      stageBounds.width) *
                      100,
                    10,
                    90
                  ),
                  y: clamp(
                    ((moveEvent.clientY - stageBounds.top - dragOffset.current.y + avatarBounds.height / 2) /
                      stageBounds.height) *
                      100,
                    22,
                    92
                  )
                });
              };

              const handleUp = (upEvent: PointerEvent) => {
                if (dragPointerId.current !== upEvent.pointerId) {
                  return;
                }

                dragPointerId.current = null;
                isDraggingRef.current = false;
                setPetState("recover");
                setEmotion("delighted");
                setLastInteraction(Date.now());
                window.removeEventListener("pointermove", handleMove);
                window.removeEventListener("pointerup", handleUp);
              };

              window.addEventListener("pointermove", handleMove);
              window.addEventListener("pointerup", handleUp);
            }}
            onPointerEnter={() => {
              if (petState === "sleep") {
                wake();
                return;
              }

              setPetState("observe");
              setEmotion("curious");
              setLastInteraction(Date.now());
            }}
            style={
              {
                "--agent-x": `${position.x}%`,
                "--agent-y": `${position.y}%`,
                "--eye-offset-x": `${eyeOffset.x}px`,
                "--eye-offset-y": `${eyeOffset.y}px`,
                "--pointer-x": `${pointerPosition.x}%`,
                "--pointer-y": `${pointerPosition.y}%`
              } as CSSProperties
            }
            tabIndex={0}
          >
            <div className="floating-agent-aura" />
            <div className="floating-agent-core">
              <span className="floating-agent-eye eye-left" />
              <span className="floating-agent-eye eye-right" />
            </div>
            <div className="floating-agent-tail tail-left" />
            <div className="floating-agent-tail tail-right" />
            <div className="floating-agent-pointer" />
            <div className="floating-agent-emote" />
            <div className="floating-agent-shadow" />
          </div>
        </div>

        <div className="floating-agent-panel">
          <p className="apple-small-label">Guide me to</p>
          <div className="floating-agent-actions">
            {(["overview", "sources", "query", "status", "network"] as const).map((area) => (
              <button
                className={`apple-chip floating-agent-chip${activeArea === area ? " active" : ""}`}
                key={area}
                onClick={() => {
                  setPetState("observe");
                  setEmotion("curious");
                  setLastInteraction(Date.now());
                  onNavigate(area);
                }}
                type="button"
              >
                {labels[area]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

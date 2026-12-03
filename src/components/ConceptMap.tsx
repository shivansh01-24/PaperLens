"use client";

import { useMemo, useState } from "react";
import { ArrowRight, GitBranch } from "lucide-react";
import type { ConceptCategory, ConceptEdge, ConceptNode } from "@/types/paper";

interface ConceptMapProps {
  summary: string;
  nodes: ConceptNode[];
  edges: ConceptEdge[];
}

const CATEGORY_STYLES: Record<
  ConceptCategory,
  { bg: string; border: string; pill: string; text: string; label: string }
> = {
  input: {
    bg: "#F8FAFC",
    border: "#CBD5E1",
    pill: "bg-slate-100 text-slate-700 border-slate-200",
    text: "#0F172A",
    label: "Input",
  },
  mechanism: {
    bg: "#EEF2FF",
    border: "#A5B4FC",
    pill: "bg-indigo-50 text-indigo-800 border-indigo-200",
    text: "#1E1B4B",
    label: "Mechanism",
  },
  architecture: {
    bg: "#F5F3FF",
    border: "#C4B5FD",
    pill: "bg-violet-50 text-violet-800 border-violet-200",
    text: "#2E1065",
    label: "Architecture",
  },
  output: {
    bg: "#ECFDF5",
    border: "#6EE7B7",
    pill: "bg-emerald-50 text-emerald-800 border-emerald-200",
    text: "#064E3B",
    label: "Output",
  },
  evaluation: {
    bg: "#FFFBEB",
    border: "#FCD34D",
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    text: "#78350F",
    label: "Evaluation",
  },
};

interface PositionedNode extends ConceptNode {
  x: number;
  y: number;
  w: number;
  h: number;
  colIdx: number;
  rowIdx: number;
}

function wrapLabelLines(label: string, maxCharsPerLine = 22): string[] {
  const words = label.trim().split(/\s+/);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word.slice(0, maxCharsPerLine - 1) + "…");
        current = "";
      }
      if (lines.length === 2) {
        break;
      }
    }
  }

  if (current && lines.length < 2) {
    lines.push(
      current.length > maxCharsPerLine
        ? current.slice(0, maxCharsPerLine - 1) + "…"
        : current
    );
  } else if (current && lines.length === 2) {
    const second = lines[1];
    lines[1] =
      second.length >= maxCharsPerLine
        ? second.slice(0, maxCharsPerLine - 1) + "…"
        : `${second.slice(0, Math.max(1, maxCharsPerLine - 2))}…`;
  }

  return lines.slice(0, 2);
}

function cubicPointAtMid(
  p0x: number,
  p0y: number,
  p1x: number,
  p1y: number,
  p2x: number,
  p2y: number,
  p3x: number,
  p3y: number
) {
  return {
    x: 0.125 * p0x + 0.375 * p1x + 0.375 * p2x + 0.125 * p3x,
    y: 0.125 * p0y + 0.375 * p1y + 0.375 * p2y + 0.125 * p3y,
  };
}

function computeEdgeGeometry(
  from: PositionedNode,
  to: PositionedNode,
  svgHeight: number
) {
  // Case 1: Same column -> vertical routing so edges never loop sideways over nodes
  if (from.colIdx === to.colIdx) {
    const goingDown = from.y < to.y;
    const rowSpan = Math.abs(from.rowIdx - to.rowIdx);

    if (rowSpan <= 1) {
      const x1 = from.x + from.w / 2;
      const y1 = goingDown ? from.y + from.h : from.y;
      const x2 = to.x + to.w / 2;
      const y2 = goingDown ? to.y : to.y + to.h;
      const path = `M ${x1} ${y1} L ${x2} ${y2}`;
      return {
        path,
        midX: (x1 + x2) / 2,
        midY: (y1 + y2) / 2,
      };
    }

    // Non-adjacent nodes in same column: gentle right-side arc
    const x1 = from.x + from.w;
    const y1 = from.y + from.h / 2;
    const x2 = to.x + to.w;
    const y2 = to.y + to.h / 2;
    const bulgeX = x1 + 42;
    const path = `M ${x1} ${y1} C ${bulgeX} ${y1}, ${bulgeX} ${y2}, ${x2} ${y2}`;
    const mid = cubicPointAtMid(x1, y1, bulgeX, y1, bulgeX, y2, x2, y2);
    return { path, midX: mid.x, midY: mid.y };
  }

  // Case 2: Backward edge (feedback loop) -> clean bottom arc below nodes
  if (from.colIdx > to.colIdx) {
    const x1 = from.x + from.w / 2;
    const y1 = from.y + from.h;
    const x2 = to.x + to.w / 2;
    const y2 = to.y + to.h;
    const arcY = Math.min(svgHeight - 16, Math.max(y1, y2) + 56);
    const path = `M ${x1} ${y1} C ${x1} ${arcY}, ${x2} ${arcY}, ${x2} ${y2}`;
    const mid = cubicPointAtMid(x1, y1, x1, arcY, x2, arcY, x2, y2);
    return { path, midX: mid.x, midY: mid.y };
  }

  // Case 3: Forward edge (left -> right)
  const x1 = from.x + from.w;
  const y1 = from.y + from.h / 2;
  const x2 = to.x;
  const y2 = to.y + to.h / 2;
  const colDiff = to.colIdx - from.colIdx;
  const dx = Math.max(18, Math.min(56, Math.abs(x2 - x1) * 0.45));

  if (colDiff > 1) {
    // Skip-column arc: gently bow above or below intermediate layers
    const bowY = (y1 + y2) / 2 <= svgHeight / 2 ? -54 : 54;
    const c1y = Math.max(24, Math.min(svgHeight - 24, y1 + bowY));
    const c2y = Math.max(24, Math.min(svgHeight - 24, y2 + bowY));
    const path = `M ${x1} ${y1} C ${x1 + dx} ${c1y}, ${x2 - dx} ${c2y}, ${x2} ${y2}`;
    const mid = cubicPointAtMid(x1, y1, x1 + dx, c1y, x2 - dx, c2y, x2, y2);
    return { path, midX: mid.x, midY: mid.y };
  }

  const path = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
  const mid = cubicPointAtMid(x1, y1, x1 + dx, y1, x2 - dx, y2, x2, y2);
  return { path, midX: mid.x, midY: mid.y };
}

export function ConceptMap({ summary, nodes, edges }: ConceptMapProps) {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? "");

  const layout = useMemo(() => {
    const svgWidth = 980;
    const nodeW = 188;
    const nodeH = 74;

    const layers = new Map<number, ConceptNode[]>();
    for (const node of nodes) {
      const clampedLayer = Math.max(0, Math.min(3, Math.round(node.layer ?? 0)));
      const existing = layers.get(clampedLayer) ?? [];
      existing.push(node);
      layers.set(clampedLayer, existing);
    }

    const activeLayers = Array.from(layers.keys()).sort((a, b) => a - b);
    const maxPerLayer = Math.max(
      1,
      ...activeLayers.map((key) => layers.get(key)?.length ?? 1)
    );
    const svgHeight = Math.max(430, maxPerLayer * 126 + 56);
    const colCount = Math.max(activeLayers.length, 1);
    const positioned = new Map<string, PositionedNode>();

    activeLayers.forEach((layerKey, colIdx) => {
      const group = layers.get(layerKey) ?? [];
      const xCenter =
        colCount === 1
          ? svgWidth / 2
          : 112 + (colIdx * (svgWidth - 224)) / (colCount - 1);

      const rowSpacing = svgHeight / (group.length + 1);
      group.forEach((node, rowIdx) => {
        const yCenter = rowSpacing * (rowIdx + 1);
        positioned.set(node.id, {
          ...node,
          x: xCenter - nodeW / 2,
          y: yCenter - nodeH / 2,
          w: nodeW,
          h: nodeH,
          colIdx,
          rowIdx,
        });
      });
    });

    return { svgWidth, svgHeight, positioned };
  }, [nodes]);

  const activeNode =
    nodes.find((n) => n.id === selectedId) ?? nodes[0] ?? null;

  const incomingEdges = edges.filter((e) => e.to === activeNode?.id);
  const outgoingEdges = edges.filter((e) => e.from === activeNode?.id);

  const legendCategories: ConceptCategory[] = useMemo(() => {
    const base: ConceptCategory[] = ["input", "mechanism", "architecture", "output"];
    if (nodes.some((n) => n.category === "evaluation")) {
      base.push("evaluation");
    }
    return base;
  }, [nodes]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-2xl tracking-tight text-zinc-900">
            Architecture &amp; Concept Map
          </h2>
          <p className="mt-1 text-sm text-zinc-600">{summary}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {legendCategories.map((cat) => (
            <span
              key={cat}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${CATEGORY_STYLES[cat].pill}`}
            >
              {CATEGORY_STYLES[cat].label}
            </span>
          ))}
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-6">
        <svg
          viewBox={`0 0 ${layout.svgWidth} ${layout.svgHeight}`}
          role="img"
          aria-label={`Concept map showing ${nodes.length} connected concepts`}
          className="h-auto min-w-[700px] w-full select-none"
        >
          <title>Paper Concept Architecture Diagram</title>
          <defs>
            <marker
              id="arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#94A3B8" />
            </marker>
            <marker
              id="arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#3730A3" />
            </marker>
          </defs>

          {/* Subtle dot grid */}
          <pattern
            id="paper-dots"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r="1" fill="#E4E4E7" />
          </pattern>
          <rect
            width={layout.svgWidth}
            height={layout.svgHeight}
            fill="url(#paper-dots)"
            rx="12"
          />

          {/* Edges */}
          {edges.map((edge, idx) => {
            const from = layout.positioned.get(edge.from);
            const to = layout.positioned.get(edge.to);
            if (!from || !to) return null;

            const isHighlighted =
              edge.from === activeNode?.id || edge.to === activeNode?.id;
            const geom = computeEdgeGeometry(from, to, layout.svgHeight);
            const labelText = edge.label.trim().slice(0, 22);
            const pillW = Math.max(46, labelText.length * 6.4 + 18);

            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <path
                  d={geom.path}
                  fill="none"
                  stroke={isHighlighted ? "#3730A3" : "#CBD5E1"}
                  strokeWidth={isHighlighted ? 2.2 : 1.5}
                  markerEnd={
                    isHighlighted ? "url(#arrow-active)" : "url(#arrow-muted)"
                  }
                />
                {labelText && (
                  <g transform={`translate(${geom.midX}, ${geom.midY})`}>
                    <rect
                      x={-pillW / 2}
                      y="-9.5"
                      width={pillW}
                      height="19"
                      rx="9.5"
                      fill="#FFFFFF"
                      stroke={isHighlighted ? "#C7D2FE" : "#E4E4E7"}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fill={isHighlighted ? "#3730A3" : "#71717A"}
                    >
                      {labelText}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {Array.from(layout.positioned.values()).map((node) => {
            const style = CATEGORY_STYLES[node.category] ?? CATEGORY_STYLES.mechanism;
            const isSelected = node.id === activeNode?.id;
            const lines = wrapLabelLines(node.label, 22);

            return (
              <g
                key={node.id}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${node.label} (${style.label})`}
                onClick={() => setSelectedId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.w}
                  height={node.h}
                  rx="12"
                  fill={isSelected ? style.bg : "#FFFFFF"}
                  stroke={isSelected ? "#3730A3" : style.border}
                  strokeWidth={isSelected ? 2.2 : 1.4}
                />
                <text
                  x={node.x + 14}
                  y={node.y + 20}
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                  fill={isSelected ? "#3730A3" : "#71717A"}
                >
                  {style.label.toUpperCase()}
                </text>
                {lines.map((line, lineIdx) => (
                  <text
                    key={lineIdx}
                    x={node.x + 14}
                    y={node.y + (lines.length === 1 ? 45 : 39 + lineIdx * 16)}
                    fontSize="12.5"
                    fontWeight="600"
                    fill={style.text}
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Keyboard-Accessible Concept Picker & Inspector */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Select Node to Inspect
          </p>
          <div className="flex flex-wrap gap-2">
            {nodes.map((node) => {
              const selected = node.id === activeNode?.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  aria-pressed={selected}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-indigo-700 ${
                    selected
                      ? "border-indigo-700 bg-indigo-50 text-indigo-950"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                  }`}
                >
                  {node.label}
                </button>
              );
            })}
          </div>
        </div>

        {activeNode && (
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                <h3 className="font-serif text-xl text-zinc-900">
                  {activeNode.label}
                </h3>
              </div>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  CATEGORY_STYLES[activeNode.category].pill
                }`}
              >
                {CATEGORY_STYLES[activeNode.category].label} ·{" "}
                {activeNode.importance === "core" ? "Core Concept" : "Supporting"}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-zinc-700">
              {activeNode.description}
            </p>

            {(incomingEdges.length > 0 || outgoingEdges.length > 0) && (
              <div className="mt-5 grid gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-2">
                {incomingEdges.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Receives From
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {incomingEdges.map((edge, idx) => {
                        const source = nodes.find((n) => n.id === edge.from);
                        return (
                          <li
                            key={`${edge.from}-${idx}`}
                            className="flex items-center gap-1.5 text-xs text-zinc-600"
                          >
                            <span>{source?.label ?? edge.from}</span>
                            <ArrowRight className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                            <span className="font-mono text-[11px] text-indigo-700">
                              {edge.label}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                {outgoingEdges.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Feeds Into
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {outgoingEdges.map((edge, idx) => {
                        const target = nodes.find((n) => n.id === edge.to);
                        return (
                          <li
                            key={`${edge.to}-${idx}`}
                            className="flex items-center gap-1.5 text-xs text-zinc-600"
                          >
                            <span className="font-mono text-[11px] text-indigo-700">
                              {edge.label}
                            </span>
                            <ArrowRight className="h-3 w-3 text-zinc-400" aria-hidden="true" />
                            <span>{target?.label ?? edge.to}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

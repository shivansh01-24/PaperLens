"use client";

import { useRef, useState } from "react";
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Layers,
  Lightbulb,
  Loader2,
  Microscope,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import type { DepthLevel, PaperAnalysis } from "@/types/paper";
import { ConceptMap } from "@/components/ConceptMap";
import { CritiqueAndStudy } from "@/components/CritiqueAndStudy";
import { AskPaperPanel } from "@/components/AskPaperPanel";

type WorkspaceTab = "brief" | "map" | "critique" | "ask";

interface SynthesisWorkspaceProps {
  paper: PaperAnalysis;
  byokKey: string;
  isLiveReady: boolean;
  isReanalyzing: boolean;
  reanalyzeError?: string | null;
  onDismissReanalyzeError?: () => void;
  onBack: () => void;
  onRerunSampleLive?: (sampleId: string) => void;
}

const WORKSPACE_TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: "brief", label: "Brief & Depth" },
  { id: "map", label: "Concept Map" },
  { id: "critique", label: "Methodology & Critique" },
  { id: "ask", label: "Ask the Paper" },
];

export function SynthesisWorkspace({
  paper,
  byokKey,
  isLiveReady,
  isReanalyzing,
  reanalyzeError,
  onDismissReanalyzeError,
  onBack,
  onRerunSampleLive,
}: SynthesisWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("brief");
  const [depth, setDepth] = useState<DepthLevel>("executive");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleTabKeyDown(e: React.KeyboardEvent, idx: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const nextIdx =
      e.key === "ArrowRight"
        ? (idx + 1) % WORKSPACE_TABS.length
        : (idx - 1 + WORKSPACE_TABS.length) % WORKSPACE_TABS.length;
    setActiveTab(WORKSPACE_TABS[nextIdx].id);
    tabRefs.current[nextIdx]?.focus();
  }

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-8 sm:pt-12">
      {/* Top Breadcrumb & Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-200/60 hover:text-zinc-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Paper</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {paper.sourceUrl ? (
            <a
              href={paper.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 font-mono text-[11px] text-zinc-600 transition hover:border-indigo-300 hover:text-indigo-800"
            >
              <span>{paper.sourceLabel}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          ) : (
            <span className="rounded-full border border-zinc-200 bg-white px-3 py-1 font-mono text-[11px] text-zinc-600">
              {paper.sourceLabel}
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium ${
              paper.mode === "live"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-zinc-200 bg-zinc-100 text-zinc-700"
            }`}
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {paper.mode === "live"
              ? `Live · ${paper.model}`
              : "Curated Instant Preview"}
          </span>

          {paper.mode === "demo" && isLiveReady && onRerunSampleLive && (
            <button
              type="button"
              disabled={isReanalyzing}
              onClick={() => onRerunSampleLive(paper.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-900 transition hover:bg-indigo-100 disabled:opacity-60"
            >
              {isReanalyzing ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
              )}
              <span>Re-synthesize Live</span>
            </button>
          )}
        </div>
      </div>

      {reanalyzeError && (
        <div
          role="alert"
          className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span>{reanalyzeError}</span>
          {onDismissReanalyzeError && (
            <button
              type="button"
              onClick={onDismissReanalyzeError}
              aria-label="Dismiss error"
              className="rounded-md p-1 text-rose-600 transition hover:bg-rose-100 hover:text-rose-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Editorial Paper Masthead */}
      <div className="mt-7 border-b border-zinc-200 pb-8">
        <h1 className="font-serif text-3xl leading-[1.14] tracking-tight text-zinc-900 sm:text-5xl">
          {paper.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-zinc-500">
          <span>
            {paper.authors.slice(0, 5).join(", ")}
            {paper.authors.length > 5 ? ` +${paper.authors.length - 5} more` : ""}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-xs text-zinc-600">
            {paper.venue} ({paper.year})
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-600">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {paper.readingTimeMinutes} min synthesis
          </span>
        </div>

        <p className="mt-5 max-w-3xl text-base leading-relaxed text-zinc-700 sm:text-lg">
          {paper.oneLineHook}
        </p>

        {/* Key Metrics Strip */}
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          {paper.keyMetrics.map((metric, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-zinc-200 bg-white px-5 py-4"
            >
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                {metric.label}
              </p>
              <p className="mt-1 font-serif text-2xl text-zinc-900">
                {metric.value}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                {metric.context}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 4-Module Workspace Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Paper synthesis views"
        className="mt-6 flex overflow-x-auto border-b border-zinc-200"
      >
        {WORKSPACE_TABS.map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`shrink-0 px-5 py-3.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-indigo-700 ${
                selected
                  ? "text-indigo-900"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="mt-8">
        {activeTab === "brief" && (
          <div role="tabpanel" aria-labelledby="tab-brief" className="space-y-8">
            {/* Depth Switcher */}
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Reading Depth
                </p>
                <p className="text-xs text-zinc-500">
                  Switch abstraction level without losing fidelity.
                </p>
              </div>
              <div
                role="group"
                aria-label="Reading depth level"
                className="inline-flex rounded-xl border border-zinc-200 bg-[#FAFAF9] p-1"
              >
                {(
                  [
                    { id: "eli5", label: "ELI5 Intuition", icon: Lightbulb },
                    { id: "executive", label: "Executive", icon: Layers },
                    { id: "technical", label: "Technical", icon: Microscope },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const active = depth === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDepth(id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                        active
                          ? "bg-white text-indigo-900 shadow-2xs"
                          : "text-zinc-600 hover:text-zinc-900"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Depth Content */}
            {depth === "eli5" && (
              <article className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  Intuition First
                </span>
                <h2 className="mt-2 font-serif text-3xl text-zinc-900">
                  The Core Idea, Simply Put
                </h2>
                <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-700">
                  {paper.briefs.eli5.summary}
                </p>

                <div className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50/50 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-900">
                    Everyday Analogy
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-indigo-950">
                    {paper.briefs.eli5.analogy}
                  </p>
                </div>

                <div className="mt-7 border-t border-zinc-100 pt-6">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Three Things to Remember
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {paper.briefs.eli5.takeaways.map((item, idx) => (
                      <li key={idx} className="text-sm leading-relaxed text-zinc-700">
                        • {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            )}

            {depth === "executive" && (
              <article className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  Executive Brief
                </span>
                <h2 className="mt-2 font-serif text-3xl text-zinc-900">
                  Research Thesis &amp; Impact
                </h2>
                <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-700">
                  {paper.briefs.executive.summary}
                </p>

                <div className="mt-6 rounded-xl border border-zinc-200 bg-[#FAFAF9] p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Why It Matters
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-800">
                    {paper.briefs.executive.whyItMatters}
                  </p>
                </div>

                <div className="mt-7 border-t border-zinc-100 pt-6">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Key Contributions
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {paper.briefs.executive.takeaways.map((item, idx) => (
                      <li key={idx} className="text-sm leading-relaxed text-zinc-700">
                        • {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            )}

            {depth === "technical" && (
              <article className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  Technical Deep-Dive
                </span>
                <h2 className="mt-2 font-serif text-3xl text-zinc-900">
                  Architecture &amp; Mechanics
                </h2>
                <p className="mt-4 max-w-3xl text-base leading-relaxed text-zinc-700">
                  {paper.briefs.technical.summary}
                </p>

                <div className="mt-6 rounded-xl border border-zinc-200 bg-[#FAFAF9] p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Implementation Notes
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-800">
                    {paper.briefs.technical.architectureNotes}
                  </p>
                </div>

                <div className="mt-7 grid gap-6 border-t border-zinc-100 pt-6 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Core Mechanisms
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {paper.briefs.technical.keyMechanisms.map((mech, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-zinc-200 bg-[#FAFAF9] px-3 py-2 font-mono text-xs text-zinc-800"
                        >
                          {mech}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Empirical Takeaways
                    </h3>
                    <ul className="mt-3 space-y-2.5">
                      {paper.briefs.technical.takeaways.map((item, idx) => (
                        <li
                          key={idx}
                          className="text-sm leading-relaxed text-zinc-700"
                        >
                          • {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            )}
          </div>
        )}

        {activeTab === "map" && (
          <div role="tabpanel" aria-labelledby="tab-map">
            <ConceptMap
              summary={paper.conceptMap.summary}
              nodes={paper.conceptMap.nodes}
              edges={paper.conceptMap.edges}
            />
          </div>
        )}

        {activeTab === "critique" && (
          <div role="tabpanel" aria-labelledby="tab-critique">
            <CritiqueAndStudy
              methodology={paper.methodology}
              critique={paper.critique}
              flashcards={paper.flashcards}
            />
          </div>
        )}

        {activeTab === "ask" && (
          <div role="tabpanel" aria-labelledby="tab-ask">
            <AskPaperPanel
              paperTitle={paper.title}
              paperContext={paper.paperContext}
              suggestedQuestions={paper.suggestedQuestions}
              byokKey={byokKey}
              isLiveReady={isLiveReady}
            />
          </div>
        )}
      </div>
    </div>
  );
}

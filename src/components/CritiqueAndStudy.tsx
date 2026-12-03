"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  HelpCircle,
  RotateCw,
} from "lucide-react";
import type { Flashcard, PaperAnalysis } from "@/types/paper";

interface CritiqueAndStudyProps {
  methodology: PaperAnalysis["methodology"];
  critique: PaperAnalysis["critique"];
  flashcards: Flashcard[];
}

export function CritiqueAndStudy({
  methodology,
  critique,
  flashcards,
}: CritiqueAndStudyProps) {
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const safeIndex = Math.min(cardIndex, Math.max(flashcards.length - 1, 0));
  const currentCard = flashcards[safeIndex];

  function goPrev() {
    setFlipped(false);
    setCardIndex((prev) => (prev === 0 ? flashcards.length - 1 : prev - 1));
  }

  function goNext() {
    setFlipped(false);
    setCardIndex((prev) => (prev === flashcards.length - 1 ? 0 : prev + 1));
  }

  return (
    <div className="space-y-12">
      {/* Methodology Pipeline */}
      <section aria-labelledby="methodology-heading">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2
              id="methodology-heading"
              className="font-serif text-2xl tracking-tight text-zinc-900"
            >
              Methodology Pipeline
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              How the paper operationalizes its core idea from input to evaluation.
            </p>
          </div>
          {methodology.datasetsOrBenchmarks.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {methodology.datasetsOrBenchmarks.map((item, idx) => (
                <span
                  key={idx}
                  className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-[11px] text-zinc-600"
                >
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>

        <ol className="mt-6 grid gap-4 sm:grid-cols-2">
          {methodology.pipelineSteps.map((step) => (
            <li
              key={step.step}
              className="rounded-2xl border border-zinc-200 bg-white p-6"
            >
              <span className="font-mono text-xs font-semibold text-indigo-700">
                STEP {step.step}
              </span>
              <h3 className="mt-2 text-base font-semibold text-zinc-900">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                {step.detail}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Critical Review */}
      <section aria-labelledby="critique-heading">
        <h2
          id="critique-heading"
          className="font-serif text-2xl tracking-tight text-zinc-900"
        >
          Peer-Style Critical Review
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          Balanced look at contributions, boundaries, implicit assumptions, and open directions.
        </p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <h3 className="text-sm font-semibold uppercase tracking-wider">
                Strengths
              </h3>
            </div>
            <ul className="mt-4 space-y-2.5">
              {critique.strengths.map((item, idx) => (
                <li
                  key={idx}
                  className="text-sm leading-relaxed text-zinc-700"
                >
                  • {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <div className="flex items-center gap-2 text-amber-700">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <h3 className="text-sm font-semibold uppercase tracking-wider">
                Limitations
              </h3>
            </div>
            <ul className="mt-4 space-y-2.5">
              {critique.limitations.map((item, idx) => (
                <li
                  key={idx}
                  className="text-sm leading-relaxed text-zinc-700"
                >
                  • {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <div className="flex items-center gap-2 text-indigo-800">
              <Compass className="h-4 w-4" aria-hidden="true" />
              <h3 className="text-sm font-semibold uppercase tracking-wider">
                Core Assumptions
              </h3>
            </div>
            <ul className="mt-4 space-y-2.5">
              {critique.assumptions.map((item, idx) => (
                <li
                  key={idx}
                  className="text-sm leading-relaxed text-zinc-700"
                >
                  • {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-6">
            <div className="flex items-center gap-2 text-zinc-700">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <h3 className="text-sm font-semibold uppercase tracking-wider">
                Open Research Questions
              </h3>
            </div>
            <ul className="mt-4 space-y-2.5">
              {critique.openQuestions.map((item, idx) => (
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
      </section>

      {/* Interactive Study Flashcards */}
      {currentCard && (
        <section aria-labelledby="flashcards-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2
                id="flashcards-heading"
                className="font-serif text-2xl tracking-tight text-zinc-900"
              >
                Comprehension Flashcards
              </h2>
              <p className="mt-1 text-sm text-zinc-600">
                Test your grasp of the paper&apos;s core ideas before moving on.
              </p>
            </div>
            <span className="font-mono text-xs text-zinc-500">
              Card {safeIndex + 1} / {flashcards.length}
            </span>
          </div>

          <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                  currentCard.difficulty === "Deep"
                    ? "border-indigo-200 bg-indigo-50 text-indigo-800"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700"
                }`}
              >
                {currentCard.difficulty} Concept
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                {flipped ? "Answer" : "Prompt"}
              </span>
            </div>

            <div className="mt-6 min-h-[120px] flex items-center">
              <p className="font-serif text-2xl leading-snug text-zinc-900 sm:text-[26px]">
                {flipped ? currentCard.back : currentCard.front}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-5">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-900 transition hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-700"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{flipped ? "Show Question" : "Reveal Answer"}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous flashcard"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-50"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next flashcard"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-50"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

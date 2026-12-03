"use client";

import { useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  FileText,
  FileUp,
  Link2,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import type { SamplePaperMeta } from "@/lib/samples";
import type { AnalyzeInputPayload } from "@/types/paper";

type InputMode = "pdf" | "arxiv" | "text";

interface IngestionHeroProps {
  samples: SamplePaperMeta[];
  isLoading: boolean;
  loadingLabel: string;
  error: string | null;
  isLiveReady: boolean;
  onSubmitAnalysis: (payload: AnalyzeInputPayload, label: string) => void;
}

const MAX_PDF_BYTES = 15 * 1024 * 1024;

export function IngestionHero({
  samples,
  isLoading,
  loadingLabel,
  error,
  isLiveReady,
  onSubmitAnalysis,
}: IngestionHeroProps) {
  const [mode, setMode] = useState<InputMode>("pdf");
  const [arxivUrl, setArxivUrl] = useState("");
  const [rawText, setRawText] = useState("");
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: number;
    base64Data: string;
  } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function readPdfFile(file: File) {
    setFileError(null);
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setFileError("Please select a valid .pdf file.");
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setFileError("PDF is larger than 15 MB. Please upload a smaller file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      if (!base64) {
        setFileError("Could not read PDF contents.");
        return;
      }
      setSelectedFile({
        name: file.name,
        size: file.size,
        base64Data: base64,
      });
    };
    reader.onerror = () => setFileError("Failed to read PDF file.");
    reader.readAsDataURL(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) readPdfFile(file);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isLoading) return;

    if (mode === "pdf") {
      if (!selectedFile) {
        setFileError("Upload or drop a PDF paper first.");
        return;
      }
      onSubmitAnalysis(
        {
          kind: "pdf",
          fileName: selectedFile.name,
          mimeType: "application/pdf",
          base64Data: selectedFile.base64Data,
        },
        `Synthesizing ${selectedFile.name} with Gemini…`
      );
    } else if (mode === "arxiv") {
      onSubmitAnalysis(
        { kind: "arxiv", arxivUrl },
        "Fetching arXiv paper & synthesizing with Gemini…"
      );
    } else {
      onSubmitAnalysis(
        { kind: "text", text: rawText },
        "Distilling manuscript with Gemini…"
      );
    }
  }

  const displayedError = fileError || error;

  return (
    <section className="mx-auto max-w-5xl px-5 pb-20 pt-14 sm:px-8 sm:pt-20">
      {/* Editorial Hero */}
      <div className="mx-auto max-w-2xl text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-xs font-medium text-zinc-600 shadow-2xs">
          <Sparkles className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
          Powered by Google Gemini API · Multimodal Synthesis
        </p>

        <h1 className="mt-6 font-serif text-4xl leading-[1.1] tracking-tight text-zinc-900 sm:text-6xl">
          Read dense research in{" "}
          <span className="italic text-indigo-900">minutes</span>, not hours.
        </h1>

        <p className="mt-5 text-base leading-relaxed text-zinc-600 sm:text-lg">
          Drop any PDF, arXiv link, or technical manuscript. PaperLens distills
          multi-depth briefs, an interactive concept map, critical review, and
          grounded streaming Q&amp;A.
        </p>
      </div>

      {/* Unified Ingestion Card */}
      <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-8">
        {/* Source Mode Switcher */}
        <div
          role="tablist"
          aria-label="Paper input method"
          className="flex items-center gap-1 border-b border-zinc-200 pb-0"
        >
          {(
            [
              { id: "pdf", label: "Upload PDF", icon: FileUp },
              { id: "arxiv", label: "arXiv Link", icon: Link2 },
              { id: "text", label: "Paste Text", icon: FileText },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setMode(id);
                  setFileError(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-indigo-700 ${
                  active
                    ? "text-indigo-900"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleFormSubmit} className="mt-6">
          {mode === "pdf" && (
            <div>
              <input
                ref={fileInputRef}
                id="pdf-upload-input"
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) readPdfFile(file);
                }}
              />
              {!selectedFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition ${
                    isDragging
                      ? "border-indigo-500 bg-indigo-50/60"
                      : "border-zinc-300 bg-[#FAFAF9] hover:border-zinc-400"
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 bg-white text-indigo-800 shadow-2xs">
                    <FileUp className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-zinc-900">
                    Drag and drop a research PDF here
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Read natively by Gemini multimodal document understanding · Max 15 MB
                  </p>
                  <label
                    htmlFor="pdf-upload-input"
                    className="mt-5 cursor-pointer rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 shadow-2xs transition hover:border-zinc-300 hover:bg-zinc-50"
                  >
                    Browse PDF file
                  </label>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-[#FAFAF9] px-4 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900">
                        {selectedFile.name}
                      </p>
                      <p className="font-mono text-xs text-zinc-500">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Ready
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    aria-label="Remove selected PDF"
                    className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-200/70 hover:text-zinc-700"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}

          {mode === "arxiv" && (
            <div>
              <label
                htmlFor="arxiv-url-input"
                className="block text-sm font-medium text-zinc-800"
              >
                arXiv Paper URL or Identifier
              </label>
              <p id="arxiv-hint" className="mt-1 text-xs text-zinc-500">
                PaperLens fetches metadata and full PDF directly from arxiv.org.
              </p>
              <input
                id="arxiv-url-input"
                type="text"
                value={arxivUrl}
                onChange={(e) => setArxivUrl(e.target.value)}
                aria-describedby="arxiv-hint"
                placeholder="https://arxiv.org/abs/1706.03762 or 2005.11401"
                className="mt-2.5 w-full rounded-xl border border-zinc-200 bg-[#FAFAF9] px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs text-zinc-400">Quick fill:</span>
                {["1706.03762", "2005.11401", "2212.08073"].map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setArxivUrl(`https://arxiv.org/abs/${id}`)}
                    className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs text-zinc-600 transition hover:border-indigo-300 hover:text-indigo-800"
                  >
                    {id}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "text" && (
            <div>
              <div className="flex items-baseline justify-between">
                <label
                  htmlFor="paper-text-input"
                  className="block text-sm font-medium text-zinc-800"
                >
                  Paste Abstract, Excerpt, or Manuscript
                </label>
                <span className="font-mono text-xs text-zinc-400">
                  {rawText.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                id="paper-text-input"
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Paste a research abstract, methodology section, or technical notes (minimum 80 characters)…"
                className="mt-2.5 w-full resize-y rounded-xl border border-zinc-200 bg-[#FAFAF9] p-4 text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {displayedError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {displayedError}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-zinc-500">
              {isLiveReady
                ? "Live synthesis enabled via Google Gemini API."
                : "Tip: Add a Gemini key in API Settings for custom PDFs, or try a curated paper below."}
            </p>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-800 px-6 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{loadingLabel}</span>
                </>
              ) : (
                <>
                  <span>Synthesize Paper</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Curated Landmark Papers */}
      <div className="mx-auto mt-16 max-w-4xl">
        <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-serif text-2xl tracking-tight text-zinc-900">
              Curated Landmark Papers
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Open a complete synthesis in one click — instant preview, plus live Gemini Q&amp;A when connected.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {samples.map((sample) => (
            <button
              key={sample.id}
              type="button"
              disabled={isLoading}
              onClick={() =>
                onSubmitAnalysis(
                  { kind: "sample", sampleId: sample.id },
                  `Opening ${sample.shortTitle}…`
                )
              }
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 disabled:opacity-60"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600">
                    {sample.tag}
                  </span>
                  <BookOpen
                    className="h-4 w-4 text-zinc-300 transition group-hover:text-indigo-700"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 font-serif text-xl leading-snug text-zinc-900 group-hover:text-indigo-950">
                  {sample.shortTitle}
                </h3>
                <p className="mt-1.5 text-xs text-zinc-500">{sample.subtitle}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs font-medium text-indigo-800">
                <span>Explore synthesis</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

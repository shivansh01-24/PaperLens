"use client";

import { useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  KeyRound,
  Sparkles,
  X,
} from "lucide-react";
import type { PaperAnalysis } from "@/types/paper";
import { analysisToMarkdown } from "@/lib/markdown";

interface HeaderProps {
  hasServerKey: boolean;
  byokKey: string;
  onSaveByokKey: (key: string) => void;
  activePaper: PaperAnalysis | null;
  onResetPaper: () => void;
}

export function Header({
  hasServerKey,
  byokKey,
  onSaveByokKey,
  activePaper,
  onResetPaper,
}: HeaderProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draftKey, setDraftKey] = useState(byokKey);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const isLiveReady = hasServerKey || byokKey.trim().length >= 10;

  function openSettings() {
    setDraftKey(byokKey);
    dialogRef.current?.showModal();
  }

  function closeSettings() {
    dialogRef.current?.close();
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draftKey.trim();
    onSaveByokKey(cleaned);
    setStatusMessage(
      cleaned ? "Session Gemini API key saved." : "Session Gemini API key cleared."
    );
    closeSettings();
  }

  function handleClearKey() {
    setDraftKey("");
    onSaveByokKey("");
    setStatusMessage("Session Gemini API key cleared.");
  }

  async function handleCopyMarkdown() {
    if (!activePaper) return;
    const md = analysisToMarkdown(activePaper);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setStatusMessage("Markdown brief copied to clipboard.");
      setTimeout(() => {
        setCopied(false);
        setStatusMessage("");
      }, 2200);
    } catch {
      setStatusMessage("Copy failed. Please use Export .md instead.");
    }
  }

  function handleDownloadMarkdown() {
    if (!activePaper) return;
    const md = analysisToMarkdown(activePaper);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const slug = activePaper.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug || "paperlens-brief"}.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-zinc-200/90 bg-[#FAFAF9]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onResetPaper}
              className="group flex items-center gap-2.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-indigo-800 shadow-2xs transition group-hover:border-indigo-300">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="flex items-baseline gap-2">
                <span className="font-serif text-xl tracking-tight text-zinc-900">
                  PaperLens
                </span>
                <span className="hidden rounded-full border border-zinc-200 bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-500 sm:inline-block">
                  gemini-3.5-flash-lite
                </span>
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {activePaper && (
              <>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {copied ? "Copied" : "Copy Brief"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
                >
                  <Download className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                  <span className="hidden sm:inline">Export .md</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={openSettings}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isLiveReady ? "bg-emerald-500" : "bg-amber-500"
                }`}
                aria-hidden="true"
              />
              <KeyRound className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              <span>{isLiveReady ? "Gemini Live" : "API Settings"}</span>
            </button>
          </div>
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {statusMessage}
        </span>
      </header>

      <dialog
        ref={dialogRef}
        aria-labelledby="gemini-settings-title"
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            closeSettings();
          }
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-xl"
      >
        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="gemini-settings-title"
                className="font-serif text-2xl tracking-tight text-zinc-900"
              >
                Google Gemini API Settings
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-zinc-600">
                {hasServerKey
                  ? "A server-side GEMINI_API_KEY is active. Optionally override it for this browser session."
                  : "No server key detected. Paste a Google AI Studio key for live PDF & arXiv analysis, or explore curated papers in Demo mode."}
              </p>
            </div>
            <button
              type="button"
              onClick={closeSettings}
              aria-label="Close settings dialog"
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="byok-api-key"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Session Gemini API Key (Optional BYOK)
              </label>
              <p id="byok-hint" className="mt-1 text-xs text-zinc-500">
                Kept only in browser sessionStorage and forwarded per-request to
                PaperLens API routes. Never stored on disk.
              </p>
              <input
                id="byok-api-key"
                type="password"
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                aria-describedby="byok-hint"
                placeholder="AIza..."
                autoComplete="off"
                className="mt-2.5 w-full rounded-xl border border-zinc-200 bg-[#FAFAF9] px-3.5 py-2.5 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              {byokKey ? (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="text-xs font-medium text-zinc-500 underline underline-offset-4 hover:text-zinc-800"
                >
                  Clear session key
                </button>
              ) : (
                <span className="text-xs text-zinc-400">
                  Model: <code className="font-mono">gemini-3.5-flash-lite</code>
                </span>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeSettings}
                  className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-900"
                >
                  Save Key
                </button>
              </div>
            </div>
          </form>
        </div>
      </dialog>
    </>
  );
}

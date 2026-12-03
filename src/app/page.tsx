"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Header } from "@/components/Header";
import { type HeroSubmission, IngestionHero } from "@/components/IngestionHero";
import { SynthesisWorkspace } from "@/components/SynthesisWorkspace";
import { SAMPLE_PAPERS } from "@/lib/samples";
import type { PaperAnalysis } from "@/types/paper";

const BYOK_STORAGE_KEY = "paperlens_gemini_api_key";
const BYOK_EVENT = "paperlens-byok-change";

function subscribeByok(callback: () => void) {
  window.addEventListener(BYOK_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(BYOK_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getByokSnapshot() {
  try {
    return sessionStorage.getItem(BYOK_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getByokServerSnapshot() {
  return "";
}

export default function HomePage() {
  const [hasServerKey, setHasServerKey] = useState(false);
  const byokKey = useSyncExternalStore(
    subscribeByok,
    getByokSnapshot,
    getByokServerSnapshot
  );
  const [activePaper, setActivePaper] = useState<PaperAnalysis | null>(null);
  const [analysisVersion, setAnalysisVersion] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Synthesizing…");
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reanalyzeError, setReanalyzeError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { hasServerKey?: boolean } | null) => {
        if (data?.hasServerKey) setHasServerKey(true);
      })
      .catch(() => {
        // Ignore transient health errors
      });
  }, []);

  function handleSaveByokKey(nextKey: string) {
    try {
      if (nextKey) {
        sessionStorage.setItem(BYOK_STORAGE_KEY, nextKey);
      } else {
        sessionStorage.removeItem(BYOK_STORAGE_KEY);
      }
      window.dispatchEvent(new Event(BYOK_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  async function parseAnalyzeResponse(response: Response) {
    const rawText = await response.text();
    let data: { analysis?: PaperAnalysis; error?: string } = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText) as {
          analysis?: PaperAnalysis;
          error?: string;
        };
      } catch {
        if (response.status === 413) {
          throw new Error(
            "PDF upload exceeded the server payload limit (~4.5 MB on hosted serverless). Try a smaller PDF or paste an arXiv URL instead."
          );
        }
        throw new Error(
          `Server returned an unexpected response (HTTP ${response.status}).`
        );
      }
    }
    if (!response.ok || !data.analysis) {
      throw new Error(
        data.error || `Could not synthesize this paper (HTTP ${response.status}).`
      );
    }
    return data.analysis;
  }

  async function runAnalysis(payload: HeroSubmission, label: string) {
    setError(null);
    setReanalyzeError(null);
    setLoadingLabel(label);
    setIsLoading(true);

    try {
      const headers: Record<string, string> = {};
      if (byokKey.trim()) {
        headers["x-gemini-api-key"] = byokKey.trim();
      }

      let body: BodyInit;
      if (payload.kind === "pdf-file") {
        const formData = new FormData();
        formData.append("file", payload.file);
        body = formData;
      } else {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(payload);
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body,
      });

      const analysis = await parseAnalyzeResponse(response);
      setActivePaper(analysis);
      setAnalysisVersion((v) => v + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unexpected synthesis error."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRerunSampleLive(sampleId: string) {
    setReanalyzeError(null);
    setIsReanalyzing(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (byokKey.trim()) {
        headers["x-gemini-api-key"] = byokKey.trim();
      }
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({
          kind: "sample",
          sampleId,
          forceLive: true,
        }),
      });
      const analysis = await parseAnalyzeResponse(response);
      setActivePaper(analysis);
      setAnalysisVersion((v) => v + 1);
    } catch (err) {
      setReanalyzeError(
        err instanceof Error ? err.message : "Live re-synthesis failed."
      );
    } finally {
      setIsReanalyzing(false);
    }
  }

  const isLiveReady = hasServerKey || byokKey.trim().length >= 10;

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        hasServerKey={hasServerKey}
        byokKey={byokKey}
        onSaveByokKey={handleSaveByokKey}
        activePaper={activePaper}
        onResetPaper={() => {
          setActivePaper(null);
          setError(null);
          setReanalyzeError(null);
        }}
      />

      <main id="main-content" className="flex-1">
        {!activePaper ? (
          <IngestionHero
            samples={SAMPLE_PAPERS}
            isLoading={isLoading}
            loadingLabel={loadingLabel}
            error={error}
            isLiveReady={isLiveReady}
            onSubmitAnalysis={runAnalysis}
          />
        ) : (
          <SynthesisWorkspace
            key={`${activePaper.id}-${activePaper.mode}-${analysisVersion}`}
            paper={activePaper}
            byokKey={byokKey}
            isLiveReady={isLiveReady}
            isReanalyzing={isReanalyzing}
            reanalyzeError={reanalyzeError}
            onDismissReanalyzeError={() => setReanalyzeError(null)}
            onBack={() => {
              setActivePaper(null);
              setError(null);
              setReanalyzeError(null);
            }}
            onRerunSampleLive={handleRerunSampleLive}
          />
        )}
      </main>

      <footer className="border-t border-zinc-200/80 bg-[#FAFAF9] py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 text-xs text-zinc-500 sm:flex-row sm:px-8">
          <p>
            PaperLens · Built for MLH HackDays LPU · Powered by{" "}
            <span className="font-medium text-zinc-700">Google Gemini API</span>
          </p>
          <p className="font-mono text-[11px] text-zinc-400">
            @google/genai · gemini-3.5-flash-lite
          </p>
        </div>
      </footer>
    </div>
  );
}

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Header } from "@/components/Header";
import { IngestionHero } from "@/components/IngestionHero";
import { SynthesisWorkspace } from "@/components/SynthesisWorkspace";
import { SAMPLE_PAPERS } from "@/lib/samples";
import type { AnalyzeInputPayload, PaperAnalysis } from "@/types/paper";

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
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Synthesizing…");
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  async function runAnalysis(payload: AnalyzeInputPayload, label: string) {
    setError(null);
    setLoadingLabel(label);
    setIsLoading(true);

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
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as {
        analysis?: PaperAnalysis;
        error?: string;
      };

      if (!response.ok || !data.analysis) {
        throw new Error(data.error || "Could not synthesize this paper.");
      }

      setActivePaper(data.analysis);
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
      const data = (await response.json()) as {
        analysis?: PaperAnalysis;
        error?: string;
      };
      if (!response.ok || !data.analysis) {
        throw new Error(data.error || "Live re-synthesis failed.");
      }
      setActivePaper(data.analysis);
    } catch (err) {
      setError(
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
            paper={activePaper}
            byokKey={byokKey}
            isLiveReady={isLiveReady}
            isReanalyzing={isReanalyzing}
            onBack={() => {
              setActivePaper(null);
              setError(null);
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
            @google/genai · gemini-3.8-flash
          </p>
        </div>
      </footer>
    </div>
  );
}

"use client";

import { type ReactNode, useRef, useState } from "react";
import { Loader2, MessageSquare, RotateCcw, Send, Sparkles } from "lucide-react";
import type { ChatMessage } from "@/types/paper";

interface AskPaperPanelProps {
  paperTitle: string;
  paperContext: string;
  suggestedQuestions: string[];
  byokKey: string;
  isLiveReady: boolean;
}

function renderInlineFormatted(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-zinc-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[12px] text-zinc-900"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split("\n");
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];

  function flushList(keyBase: number) {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyBase}`} className="my-2 space-y-1.5 pl-4">
        {listItems.map((item, idx) => (
          <li key={idx} className="list-disc text-sm leading-relaxed">
            {renderInlineFormatted(item)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  }

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("- ") || trimmed.startsWith("• ") || trimmed.startsWith("* ")) {
      listItems.push(trimmed.slice(2));
      return;
    }

    flushList(idx);

    if (!trimmed) {
      blocks.push(<div key={`sp-${idx}`} className="h-2" />);
      return;
    }

    if (trimmed.startsWith("> ")) {
      blocks.push(
        <blockquote
          key={`bq-${idx}`}
          className="my-2 border-l-2 border-indigo-300 bg-white/80 py-1.5 pl-3 text-xs leading-relaxed text-zinc-600"
        >
          {renderInlineFormatted(trimmed.slice(2))}
        </blockquote>
      );
      return;
    }

    blocks.push(
      <p key={`p-${idx}`} className="text-sm leading-relaxed">
        {renderInlineFormatted(line)}
      </p>
    );
  });

  flushList(lines.length);
  return <div className="space-y-1">{blocks}</div>;
}

export function AskPaperPanel({
  paperTitle,
  paperContext,
  suggestedQuestions,
  byokKey,
  isLiveReady,
}: AskPaperPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const msgCounterRef = useRef(0);

  async function sendQuestion(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;

    setError(null);
    msgCounterRef.current += 1;
    const userId = `u-${msgCounterRef.current}`;
    msgCounterRef.current += 1;
    const assistantId = `a-${msgCounterRef.current}`;

    const userMsg: ChatMessage = {
      id: userId,
      role: "user",
      content: trimmed,
    };
    const historySnapshot = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setQuestion("");
    setIsStreaming(true);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (byokKey.trim()) {
        headers["x-gemini-api-key"] = byokKey.trim();
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers,
        body: JSON.stringify({
          question: trimmed,
          paperTitle,
          paperContext,
          history: historySnapshot,
        }),
      });

      if (!response.ok) {
        const rawErr = await response.text();
        let errMessage = `Failed to query Gemini (HTTP ${response.status}).`;
        if (rawErr) {
          try {
            const parsed = JSON.parse(rawErr) as { error?: string };
            if (parsed.error) errMessage = parsed.error;
          } catch {
            // Keep default HTTP error message
          }
        }
        throw new Error(errMessage);
      }

      const modeHeader = response.headers.get("X-PaperLens-Mode");
      const mode: "live" | "demo" = modeHeader === "live" ? "live" : "demo";
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Streaming reader unavailable.");
      }

      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          const tail = decoder.decode();
          if (tail) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + tail, mode }
                  : m
              )
            );
          }
          break;
        }
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: m.content + chunk, mode }
              : m
          )
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not generate an answer.";
      setError(msg);
      setMessages((prev) => prev.filter((m) => m.id !== assistantId));
    } finally {
      setIsStreaming(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendQuestion(question);
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-3 border-b border-zinc-100 pb-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-2xl tracking-tight text-zinc-900">
            Ask the Paper
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Grounded Q&amp;A scoped strictly to{" "}
            <span className="font-medium text-zinc-900">{paperTitle}</span>.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {messages.length > 0 && !isStreaming && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError(null);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-[#FAFAF9] px-3 py-1 font-mono text-[11px] text-zinc-600">
            <Sparkles className="h-3 w-3 text-indigo-700" aria-hidden="true" />
            {isLiveReady ? "Streaming · gemini-3.5-flash-lite" : "Demo Context Mode"}
          </span>
        </div>
      </div>

      {/* Suggested Starter Prompts */}
      {messages.length === 0 && (
        <div className="py-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Suggested Questions</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {suggestedQuestions.map((q, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isStreaming}
                onClick={() => void sendQuestion(q)}
                className="rounded-xl border border-zinc-200 bg-[#FAFAF9] px-3.5 py-2 text-left text-xs font-medium text-zinc-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-950"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation Thread */}
      {messages.length > 0 && (
        <div className="my-6 space-y-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl p-5 ${
                msg.role === "user"
                  ? "ml-auto max-w-2xl border border-indigo-100 bg-indigo-50/60 text-zinc-900"
                  : "border border-zinc-200 bg-[#FAFAF9] text-zinc-800"
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  {msg.role === "user" ? "You" : "PaperLens"}
                </span>
                {msg.mode && (
                  <span className="font-mono text-[10px] text-zinc-400">
                    {msg.mode === "live" ? "Live Gemini" : "Demo Hint"}
                  </span>
                )}
              </div>
              <div>
                {msg.content ? (
                  msg.role === "user" ? (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">
                      {msg.content}
                    </p>
                  ) : (
                    <FormattedMessage content={msg.content} />
                  )
                ) : (
                  <span className="inline-flex items-center gap-2 text-sm text-zinc-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Thinking with Gemini…
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          {error}
        </div>
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="mt-4 flex gap-3">
        <label htmlFor="ask-paper-input" className="sr-only">
          Ask a question about this paper
        </label>
        <input
          id="ask-paper-input"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={isStreaming}
          placeholder="Ask about equations, ablations, limitations, or design choices…"
          className="flex-1 rounded-xl border border-zinc-200 bg-[#FAFAF9] px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isStreaming || !question.trim()}
          aria-label="Send question"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-800 px-5 text-sm font-medium text-white transition hover:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isStreaming ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Ask</span>
        </button>
      </form>
    </div>
  );
}

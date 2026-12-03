import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { PaperAnalysis } from "@/types/paper";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
] as const;

export function isTransientGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  return (
    msg.includes("503") ||
    msg.includes("high demand") ||
    msg.includes("temporarily") ||
    msg.includes("unavailable") ||
    msg.includes("overloaded") ||
    msg.includes("429") ||
    msg.includes("rate limit")
  );
}

export function resolveApiKey(byokHeader?: string | null): {
  apiKey: string | null;
  source: "byok" | "server" | "none";
} {
  const cleanByok = byokHeader?.trim();
  if (cleanByok && cleanByok.length >= 10) {
    return { apiKey: cleanByok, source: "byok" };
  }
  const serverKey = process.env.GEMINI_API_KEY?.trim();
  if (serverKey && serverKey.length >= 10) {
    return { apiKey: serverKey, source: "server" };
  }
  return { apiKey: null, source: "none" };
}

export function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({ apiKey });
}

export const GeminiPaperOutputSchema = z.object({
  title: z.string().min(1),
  authors: z.array(z.string()).min(1),
  year: z.string().default("Unspecified"),
  venue: z.string().default("Unspecified"),
  readingTimeMinutes: z.number().default(5),
  oneLineHook: z.string().min(1),
  briefs: z.object({
    eli5: z.object({
      summary: z.string().min(1),
      analogy: z.string().min(1),
      takeaways: z.array(z.string()).min(1),
    }),
    executive: z.object({
      summary: z.string().min(1),
      whyItMatters: z.string().min(1),
      takeaways: z.array(z.string()).min(1),
    }),
    technical: z.object({
      summary: z.string().min(1),
      architectureNotes: z.string().min(1),
      keyMechanisms: z.array(z.string()).min(1),
      takeaways: z.array(z.string()).min(1),
    }),
  }),
  keyMetrics: z
    .array(
      z.object({
        label: z.string().min(1),
        value: z.string().min(1),
        context: z.string().default(""),
      })
    )
    .min(1),
  conceptMap: z.object({
    summary: z.string().default(""),
    nodes: z
      .array(
        z.object({
          id: z.string().min(1),
          label: z.string().min(1),
          category: z
            .enum(["input", "mechanism", "architecture", "output", "evaluation"])
            .catch("mechanism"),
          description: z.string().default(""),
          importance: z.enum(["core", "supporting"]).catch("core"),
          layer: z.number().default(1),
        })
      )
      .min(2),
    edges: z
      .array(
        z.object({
          from: z.string(),
          to: z.string(),
          label: z.string().default(""),
        })
      )
      .default([]),
  }),
  methodology: z.object({
    pipelineSteps: z
      .array(
        z.object({
          step: z.string(),
          title: z.string(),
          detail: z.string(),
        })
      )
      .min(1),
    datasetsOrBenchmarks: z.array(z.string()).default([]),
  }),
  critique: z.object({
    strengths: z.array(z.string()).min(1),
    limitations: z.array(z.string()).min(1),
    assumptions: z.array(z.string()).min(1),
    openQuestions: z.array(z.string()).min(1),
  }),
  flashcards: z
    .array(
      z.object({
        id: z.string().min(1),
        front: z.string().min(1),
        back: z.string().min(1),
        difficulty: z.enum(["Core", "Deep"]).catch("Core"),
      })
    )
    .min(1),
  suggestedQuestions: z.array(z.string()).min(1),
  paperContext: z.string().default(""),
});

export const PAPER_ANALYSIS_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: [
    "title",
    "authors",
    "year",
    "venue",
    "readingTimeMinutes",
    "oneLineHook",
    "briefs",
    "keyMetrics",
    "conceptMap",
    "methodology",
    "critique",
    "flashcards",
    "suggestedQuestions",
    "paperContext",
  ],
  properties: {
    title: { type: "string" },
    authors: { type: "array", items: { type: "string" } },
    year: { type: "string" },
    venue: { type: "string" },
    readingTimeMinutes: { type: "integer" },
    oneLineHook: { type: "string" },
    briefs: {
      type: "object",
      additionalProperties: false,
      required: ["eli5", "executive", "technical"],
      properties: {
        eli5: {
          type: "object",
          additionalProperties: false,
          required: ["summary", "analogy", "takeaways"],
          properties: {
            summary: { type: "string" },
            analogy: { type: "string" },
            takeaways: { type: "array", items: { type: "string" } },
          },
        },
        executive: {
          type: "object",
          additionalProperties: false,
          required: ["summary", "whyItMatters", "takeaways"],
          properties: {
            summary: { type: "string" },
            whyItMatters: { type: "string" },
            takeaways: { type: "array", items: { type: "string" } },
          },
        },
        technical: {
          type: "object",
          additionalProperties: false,
          required: [
            "summary",
            "architectureNotes",
            "keyMechanisms",
            "takeaways",
          ],
          properties: {
            summary: { type: "string" },
            architectureNotes: { type: "string" },
            keyMechanisms: { type: "array", items: { type: "string" } },
            takeaways: { type: "array", items: { type: "string" } },
          },
        },
      },
    },
    keyMetrics: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "value", "context"],
        properties: {
          label: { type: "string" },
          value: { type: "string" },
          context: { type: "string" },
        },
      },
    },
    conceptMap: {
      type: "object",
      additionalProperties: false,
      required: ["summary", "nodes", "edges"],
      properties: {
        summary: { type: "string" },
        nodes: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: [
              "id",
              "label",
              "category",
              "description",
              "importance",
              "layer",
            ],
            properties: {
              id: { type: "string" },
              label: { type: "string" },
              category: {
                type: "string",
                enum: [
                  "input",
                  "mechanism",
                  "architecture",
                  "output",
                  "evaluation",
                ],
              },
              description: { type: "string" },
              importance: { type: "string", enum: ["core", "supporting"] },
              layer: { type: "integer", enum: [0, 1, 2, 3] },
            },
          },
        },
        edges: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["from", "to", "label"],
            properties: {
              from: { type: "string" },
              to: { type: "string" },
              label: { type: "string" },
            },
          },
        },
      },
    },
    methodology: {
      type: "object",
      additionalProperties: false,
      required: ["pipelineSteps", "datasetsOrBenchmarks"],
      properties: {
        pipelineSteps: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["step", "title", "detail"],
            properties: {
              step: { type: "string" },
              title: { type: "string" },
              detail: { type: "string" },
            },
          },
        },
        datasetsOrBenchmarks: { type: "array", items: { type: "string" } },
      },
    },
    critique: {
      type: "object",
      additionalProperties: false,
      required: ["strengths", "limitations", "assumptions", "openQuestions"],
      properties: {
        strengths: { type: "array", items: { type: "string" } },
        limitations: { type: "array", items: { type: "string" } },
        assumptions: { type: "array", items: { type: "string" } },
        openQuestions: { type: "array", items: { type: "string" } },
      },
    },
    flashcards: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "front", "back", "difficulty"],
        properties: {
          id: { type: "string" },
          front: { type: "string" },
          back: { type: "string" },
          difficulty: { type: "string", enum: ["Core", "Deep"] },
        },
      },
    },
    suggestedQuestions: { type: "array", items: { type: "string" } },
    paperContext: { type: "string" },
  },
};

export const SYNTHESIS_SYSTEM_INSTRUCTION = `You are PaperLens, an elite scientific research analyst and technical educator.
Analyze the provided research paper, PDF document, or technical text accurately and faithfully.
Rules:
1. Ground every claim, metric, author, and critique strictly in the provided source material. If something is absent (e.g. venue or year), state "Unspecified" rather than inventing data.
2. Make the three depth levels genuinely distinct:
   - eli5: crystal-clear plain-English intuition + concrete everyday analogy.
   - executive: strategic research framing, impact, and key empirical takeaways.
   - technical: architectural mechanics, mathematical/algorithmic details, hyperparameters, complexity.
3. For conceptMap: create 5 to 8 concise nodes organized cleanly across layers 0 (inputs/problem), 1 (core mechanisms), 2 (architecture/synthesis), 3 (outputs/evaluation), with directed edges connecting valid node IDs.
4. For paperContext: produce a dense, information-rich 400-800 word factual digest capturing all key facts, numbers, equations/mechanisms, datasets, and limitations so follow-up Q&A remains strictly grounded.`;

export function sanitizeConceptGraph(
  parsed: z.infer<typeof GeminiPaperOutputSchema>
): PaperAnalysis["conceptMap"] {
  const nodes = parsed.conceptMap.nodes.slice(0, 9).map((node) => ({
    ...node,
    layer: Math.max(0, Math.min(3, Math.round(node.layer))),
  }));
  const validIds = new Set(nodes.map((n) => n.id));
  const cleanEdges = parsed.conceptMap.edges
    .filter(
      (edge) =>
        validIds.has(edge.from) && validIds.has(edge.to) && edge.from !== edge.to
    )
    .slice(0, 14);
  return {
    summary: parsed.conceptMap.summary,
    nodes,
    edges: cleanEdges,
  };
}

export function normalizeGeminiPaperOutput(
  raw: unknown
): Omit<PaperAnalysis, "id" | "sourceLabel" | "sourceUrl" | "mode" | "model"> {
  const parsed = GeminiPaperOutputSchema.parse(raw);
  const cleanAuthors = parsed.authors
    .map((a) => a.trim())
    .filter(Boolean)
    .slice(0, 20);

  const fallbackContext = [
    `Paper: ${parsed.title} (${parsed.year}, ${parsed.venue}).`,
    parsed.oneLineHook,
    parsed.briefs.executive.summary,
    parsed.briefs.technical.summary,
  ].join(" ");

  return {
    title: parsed.title.trim(),
    authors: cleanAuthors.length > 0 ? cleanAuthors : ["Authors Unspecified"],
    year: parsed.year.trim() || "Unspecified",
    venue: parsed.venue.trim() || "Unspecified",
    readingTimeMinutes: Math.max(
      1,
      Math.min(60, Math.round(parsed.readingTimeMinutes || 5))
    ),
    oneLineHook: parsed.oneLineHook.trim(),
    briefs: {
      eli5: {
        summary: parsed.briefs.eli5.summary.trim(),
        analogy: parsed.briefs.eli5.analogy.trim(),
        takeaways: parsed.briefs.eli5.takeaways.slice(0, 5),
      },
      executive: {
        summary: parsed.briefs.executive.summary.trim(),
        whyItMatters: parsed.briefs.executive.whyItMatters.trim(),
        takeaways: parsed.briefs.executive.takeaways.slice(0, 5),
      },
      technical: {
        summary: parsed.briefs.technical.summary.trim(),
        architectureNotes: parsed.briefs.technical.architectureNotes.trim(),
        keyMechanisms: parsed.briefs.technical.keyMechanisms.slice(0, 6),
        takeaways: parsed.briefs.technical.takeaways.slice(0, 5),
      },
    },
    keyMetrics: parsed.keyMetrics.slice(0, 4),
    conceptMap: sanitizeConceptGraph(parsed),
    methodology: {
      pipelineSteps: parsed.methodology.pipelineSteps.slice(0, 6),
      datasetsOrBenchmarks: parsed.methodology.datasetsOrBenchmarks.slice(0, 6),
    },
    critique: {
      strengths: parsed.critique.strengths.slice(0, 4),
      limitations: parsed.critique.limitations.slice(0, 4),
      assumptions: parsed.critique.assumptions.slice(0, 4),
      openQuestions: parsed.critique.openQuestions.slice(0, 4),
    },
    flashcards: parsed.flashcards.slice(0, 6),
    suggestedQuestions: parsed.suggestedQuestions.slice(0, 4),
    paperContext:
      parsed.paperContext.trim().length >= 20
        ? parsed.paperContext.trim()
        : fallbackContext,
  };
}

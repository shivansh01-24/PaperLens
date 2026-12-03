import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { PaperAnalysis } from "@/types/paper";

export const GEMINI_MODEL = "gemini-3.8-flash";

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
  authors: z.array(z.string()).min(1).max(12),
  year: z.string().min(1),
  venue: z.string().min(1),
  readingTimeMinutes: z.number().int().min(1).max(60),
  oneLineHook: z.string().min(1),
  briefs: z.object({
    eli5: z.object({
      summary: z.string().min(1),
      analogy: z.string().min(1),
      takeaways: z.array(z.string()).min(2).max(5),
    }),
    executive: z.object({
      summary: z.string().min(1),
      whyItMatters: z.string().min(1),
      takeaways: z.array(z.string()).min(2).max(5),
    }),
    technical: z.object({
      summary: z.string().min(1),
      architectureNotes: z.string().min(1),
      keyMechanisms: z.array(z.string()).min(2).max(6),
      takeaways: z.array(z.string()).min(2).max(5),
    }),
  }),
  keyMetrics: z
    .array(
      z.object({
        label: z.string(),
        value: z.string(),
        context: z.string(),
      })
    )
    .min(1)
    .max(4),
  conceptMap: z.object({
    summary: z.string(),
    nodes: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
          category: z.enum([
            "input",
            "mechanism",
            "architecture",
            "output",
            "evaluation",
          ]),
          description: z.string(),
          importance: z.enum(["core", "supporting"]),
          layer: z.number().int().min(0).max(3),
        })
      )
      .min(4)
      .max(9),
    edges: z
      .array(
        z.object({
          from: z.string(),
          to: z.string(),
          label: z.string(),
        })
      )
      .min(3)
      .max(14),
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
      .min(2)
      .max(6),
    datasetsOrBenchmarks: z.array(z.string()).min(1).max(6),
  }),
  critique: z.object({
    strengths: z.array(z.string()).min(1).max(4),
    limitations: z.array(z.string()).min(1).max(4),
    assumptions: z.array(z.string()).min(1).max(4),
    openQuestions: z.array(z.string()).min(1).max(4),
  }),
  flashcards: z
    .array(
      z.object({
        id: z.string(),
        front: z.string(),
        back: z.string(),
        difficulty: z.enum(["Core", "Deep"]),
      })
    )
    .min(3)
    .max(6),
  suggestedQuestions: z.array(z.string()).min(2).max(4),
  paperContext: z.string().min(20),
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
              layer: { type: "integer" },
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
  const validIds = new Set(parsed.conceptMap.nodes.map((n) => n.id));
  const cleanEdges = parsed.conceptMap.edges.filter(
    (edge) => validIds.has(edge.from) && validIds.has(edge.to) && edge.from !== edge.to
  );
  return {
    ...parsed.conceptMap,
    edges: cleanEdges,
  };
}

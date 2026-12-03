import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { fetchArxivPaper } from "@/lib/arxiv";
import {
  GEMINI_MODEL,
  GeminiPaperOutputSchema,
  PAPER_ANALYSIS_JSON_SCHEMA,
  SYNTHESIS_SYSTEM_INSTRUCTION,
  createGeminiClient,
  resolveApiKey,
  sanitizeConceptGraph,
} from "@/lib/gemini";
import { getSampleById } from "@/lib/samples";
import type { PaperAnalysis } from "@/types/paper";

export const runtime = "nodejs";
export const maxDuration = 60;

const AnalyzeRequestSchema = z.object({
  kind: z.enum(["sample", "text", "arxiv", "pdf"]),
  sampleId: z.string().optional(),
  forceLive: z.boolean().optional(),
  text: z.string().optional(),
  arxivUrl: z.string().optional(),
  fileName: z.string().optional(),
  mimeType: z.string().optional(),
  base64Data: z.string().optional(),
});

const MAX_TEXT_CHARS = 150_000;
const MAX_PDF_BASE64_CHARS = 20_000_000; // ~15 MB binary PDF

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsedBody = AnalyzeRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: "Unsupported analysis payload.", details: parsedBody.error.flatten() },
      { status: 400 }
    );
  }

  const body = parsedBody.data;
  const byokKey = request.headers.get("x-gemini-api-key");
  const { apiKey } = resolveApiKey(byokKey);

  // Sample path: instant curated preview unless forceLive is requested with an available key
  if (body.kind === "sample") {
    const sample = body.sampleId ? getSampleById(body.sampleId) : undefined;
    if (!sample) {
      return NextResponse.json(
        { error: "Requested sample paper was not found." },
        { status: 404 }
      );
    }
    if (!body.forceLive || !apiKey) {
      return NextResponse.json({ analysis: sample.analysis });
    }
  }

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "No Gemini API key is configured. Add a session API key in Settings (top right) or explore one of the 3 curated papers in Instant Demo mode.",
        code: "MISSING_API_KEY",
      },
      { status: 400 }
    );
  }

  // Build multimodal or text input for Gemini Interactions API
  let sourceLabel = "Pasted Text";
  let sourceUrl: string | undefined;
  let resultId = `paper-${Date.now()}`;
  const inputBlocks: Array<
    | { type: "text"; text: string }
    | { type: "document"; data: string; mime_type: "application/pdf" }
  > = [];

  try {
    if (body.kind === "sample") {
      const sample = getSampleById(body.sampleId ?? "");
      if (!sample) {
        return NextResponse.json({ error: "Sample not found." }, { status: 404 });
      }
      sourceLabel = `arXiv:${sample.arxivId}`;
      sourceUrl = sample.sourceUrl;
      resultId = sample.id;
      const arxiv = await fetchArxivPaper(sample.arxivId);
      if (arxiv.pdfBase64) {
        inputBlocks.push({
          type: "document",
          data: arxiv.pdfBase64,
          mime_type: "application/pdf",
        });
      }
      inputBlocks.push({
        type: "text",
        text: `Analyze this research paper thoroughly.\nTitle: ${arxiv.title}\nAuthors: ${arxiv.authors.join(", ")}\nYear: ${arxiv.year}\nAbstract:\n${arxiv.abstract}`,
      });
    } else if (body.kind === "pdf") {
      if (!body.base64Data) {
        return NextResponse.json(
          { error: "Please attach a PDF file before analyzing." },
          { status: 400 }
        );
      }
      if (body.mimeType && body.mimeType !== "application/pdf") {
        return NextResponse.json(
          { error: "Only PDF documents (application/pdf) are supported." },
          { status: 400 }
        );
      }
      if (body.base64Data.length > MAX_PDF_BASE64_CHARS) {
        return NextResponse.json(
          { error: "PDF exceeds the 15 MB limit. Please upload a smaller PDF." },
          { status: 413 }
        );
      }
      sourceLabel = body.fileName ? `PDF · ${body.fileName}` : "PDF Upload";
      inputBlocks.push({
        type: "document",
        data: body.base64Data,
        mime_type: "application/pdf",
      });
      inputBlocks.push({
        type: "text",
        text: `Analyze the attached PDF research paper${body.fileName ? ` (${body.fileName})` : ""} and return the complete structured synthesis JSON.`,
      });
    } else if (body.kind === "arxiv") {
      const arxivInput = body.arxivUrl?.trim() ?? "";
      if (!arxivInput) {
        return NextResponse.json(
          { error: "Please enter an arXiv URL or paper ID (e.g. 1706.03762)." },
          { status: 400 }
        );
      }
      const arxiv = await fetchArxivPaper(arxivInput);
      sourceLabel = `arXiv:${arxiv.arxivId}`;
      sourceUrl = arxiv.absUrl;
      if (arxiv.pdfBase64) {
        inputBlocks.push({
          type: "document",
          data: arxiv.pdfBase64,
          mime_type: "application/pdf",
        });
      }
      inputBlocks.push({
        type: "text",
        text: `Analyze this arXiv paper completely.\nTitle: ${arxiv.title}\nAuthors: ${arxiv.authors.join(", ")}\nYear: ${arxiv.year}\nURL: ${arxiv.absUrl}\nAbstract:\n${arxiv.abstract}`,
      });
    } else if (body.kind === "text") {
      const text = body.text?.trim() ?? "";
      if (text.length < 80) {
        return NextResponse.json(
          {
            error:
              "Please paste at least 80 characters of paper abstract, notes, or technical text.",
          },
          { status: 400 }
        );
      }
      if (text.length > MAX_TEXT_CHARS) {
        return NextResponse.json(
          {
            error: `Text exceeds the ${MAX_TEXT_CHARS.toLocaleString()} character limit.`,
          },
          { status: 413 }
        );
      }
      sourceLabel = "Pasted Manuscript";
      inputBlocks.push({
        type: "text",
        text: `Analyze the following research paper / technical document and return the complete structured synthesis JSON:\n\n${text}`,
      });
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to prepare source paper.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const client = createGeminiClient(apiKey);
    const interaction = await client.interactions.create({
      model: GEMINI_MODEL,
      input: inputBlocks,
      system_instruction: SYNTHESIS_SYSTEM_INSTRUCTION,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: PAPER_ANALYSIS_JSON_SCHEMA,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: "Gemini returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    const cleanedJson = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const jsonData = JSON.parse(cleanedJson);
    const validated = GeminiPaperOutputSchema.parse(jsonData);

    const analysis: PaperAnalysis = {
      id: resultId,
      title: validated.title,
      authors: validated.authors,
      year: validated.year,
      venue: validated.venue,
      sourceLabel,
      sourceUrl,
      mode: "live",
      model: GEMINI_MODEL,
      readingTimeMinutes: validated.readingTimeMinutes,
      oneLineHook: validated.oneLineHook,
      briefs: validated.briefs,
      keyMetrics: validated.keyMetrics,
      conceptMap: sanitizeConceptGraph(validated),
      methodology: validated.methodology,
      critique: validated.critique,
      flashcards: validated.flashcards,
      suggestedQuestions: validated.suggestedQuestions,
      paperContext: validated.paperContext,
    };

    return NextResponse.json({ analysis });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gemini synthesis request failed.";
    const status = message.toLowerCase().includes("api key") ? 401 : 502;
    return NextResponse.json(
      { error: `Gemini API error: ${message}` },
      { status }
    );
  }
}

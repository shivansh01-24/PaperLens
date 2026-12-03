import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { GEMINI_MODEL, createGeminiClient, resolveApiKey } from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

const ChatRequestSchema = z.object({
  question: z.string().min(1).max(2000),
  paperTitle: z.string().min(1).max(300),
  paperContext: z.string().min(10).max(40_000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .max(12)
    .optional(),
});

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid chat question payload." },
      { status: 400 }
    );
  }

  const { question, paperTitle, paperContext, history = [] } = parsed.data;
  const byokKey = request.headers.get("x-gemini-api-key");
  const { apiKey } = resolveApiKey(byokKey);

  // If no API key is present, return a transparent grounded preview hint stream
  if (!apiKey) {
    const demoReply = [
      `**Demo Mode (No Gemini API Key Configured):** Live streaming Q&A uses Google's \`${GEMINI_MODEL}\` model via \`@google/genai\`.`,
      "",
      `From the stored context for **${paperTitle}**, here is the relevant digest:`,
      `> ${paperContext.slice(0, 420)}${paperContext.length > 420 ? "…" : ""}`,
      "",
      `To ask open-ended follow-up questions about *"${question}"* with real-time streaming answers, open **API Settings** in the top bar and paste a Gemini API key (or set \`GEMINI_API_KEY\` on the server).`,
    ].join("\n");

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(demoReply));
        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-PaperLens-Mode": "demo",
      },
    });
  }

  const historyTranscript = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");

  const systemInstruction = `You are PaperLens Q&A, a precise scientific assistant answering questions strictly grounded in the paper "${paperTitle}".
Rules:
- Base your answer on the provided Paper Context below.
- If the context does not contain a specific detail or experiment, explicitly say what is missing rather than guessing.
- Be concise, structured, and clear (use short bullet points or bold terms where helpful).

Paper Context:
${paperContext}`;

  const promptText = historyTranscript
    ? `Previous conversation:\n${historyTranscript}\n\nCurrent question: ${question}`
    : question;

  try {
    const client = createGeminiClient(apiKey);
    const geminiStream = await client.interactions.create({
      model: GEMINI_MODEL,
      input: promptText,
      system_instruction: systemInstruction,
      stream: true,
      store: false,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of geminiStream) {
            if (
              event.event_type === "step.delta" &&
              event.delta.type === "text" &&
              event.delta.text
            ) {
              controller.enqueue(encoder.encode(event.delta.text));
            }
          }
          controller.close();
        } catch (streamErr) {
          const msg =
            streamErr instanceof Error ? streamErr.message : "Streaming interrupted.";
          controller.enqueue(encoder.encode(`\n\n[Stream error: ${msg}]`));
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-PaperLens-Mode": "live",
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to start Gemini stream.";
    return NextResponse.json(
      { error: `Gemini Q&A error: ${message}` },
      { status: 502 }
    );
  }
}

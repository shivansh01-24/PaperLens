import { NextResponse } from "next/server";
import { GEMINI_MODEL, resolveApiKey } from "@/lib/gemini";

export const runtime = "nodejs";

export async function GET() {
  const { source } = resolveApiKey();
  return NextResponse.json({
    ok: true,
    hasServerKey: source === "server",
    model: GEMINI_MODEL,
  });
}

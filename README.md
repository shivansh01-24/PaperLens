# PaperLens

**Research Paper & Technical Document Synthesizer powered by the Google Gemini API**

Built for **MLH HackDays LPU** — targeting the **Best Use of the Google Gemini API** prize category.

---

## What PaperLens Does

Dense academic PDFs and arXiv preprints slow down engineers, students, and researchers. **PaperLens** turns any PDF, `arxiv.org` link, or pasted manuscript into a calm, spacious, multi-depth reading workspace:

1. **Multi-Depth Briefs (`ELI5` / `Executive` / `Technical`)** — Switch abstraction level without losing fidelity, complete with analogies, strategic takeaways, core mechanisms, and key empirical metrics.
2. **Interactive Concept Map** — Gemini synthesizes a structured directed graph (`nodes` + `edges` via JSON Schema) rendered as an interactive layered SVG architecture diagram with click/keyboard node inspection.
3. **Methodology, Critical Review & Study Flashcards** — Step-by-step pipeline breakdown, balanced peer-style critique (Strengths, Limitations, Assumptions, Open Questions), and interactive comprehension flashcards.
4. **Grounded "Ask the Paper" Streaming Q&A** — Real-time token streaming via Gemini Interactions API (`gemini-3.5-flash-lite` with `gemini-3.8-flash` fallback) scoped strictly to the paper's content, with starter questions and multi-turn memory.
5. **One-Click Markdown Export & Copy** — Export or copy the full structured synthesis as `.md`.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript
- **Styling**: Tailwind CSS v4 (spacious editorial light-mode canvas `#FAFAF9`, `Instrument Serif` + `Plus Jakarta Sans` + `JetBrains Mono`)
- **AI**: Google Gemini API via the official `@google/genai` SDK (`gemini-3.5-flash-lite` + `gemini-3.8-flash` fallback, Interactions API with multimodal PDF `document` input, structured JSON Schema `response_format`, and streaming SSE)
- **Validation**: Zod schema validation + safe `arxiv.org` XML/PDF ingestion

---

## Quick Start

```bash
npm install
cp .env.example .env.local
# Optional: set GEMINI_API_KEY=your_key in .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Hybrid Demo + Live API Support

- **Instant Demo Mode**: Works immediately with 0 setup on 3 curated landmark papers (*Attention Is All You Need*, *Retrieval-Augmented Generation*, and *Constitutional AI*).
- **Live Server Key**: Set `GEMINI_API_KEY` in `.env.local` (or Vercel Environment Variables) to enable live PDF, arXiv, and text synthesis plus streaming Q&A for all visitors.
- **Session BYOK**: Users can also paste a Google AI Studio key in **API Settings** (kept in browser `sessionStorage` and sent per-request only).

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts   # Multimodal PDF / arXiv / text -> Gemini structured JSON
│   │   ├── chat/route.ts      # Streaming grounded Q&A via @google/genai
│   │   └── health/route.ts    # Server API key readiness check
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AskPaperPanel.tsx      # Streaming Q&A thread
│   ├── ConceptMap.tsx         # Interactive layered SVG concept diagram + inspector
│   ├── CritiqueAndStudy.tsx   # Methodology pipeline, critical review, & flashcards
│   ├── Header.tsx             # Minimal top bar, .md export, native <dialog> API settings
│   ├── IngestionHero.tsx      # PDF dropzone, arXiv fetcher, text paste, & curated papers
│   └── SynthesisWorkspace.tsx # 4-module editorial workspace & depth switcher
├── lib/
│   ├── arxiv.ts               # Safe arXiv URL/ID parser & Atom + PDF fetcher
│   ├── gemini.ts              # @google/genai client, JSON schema, Zod validation
│   ├── markdown.ts            # Clean Markdown brief exporter
│   └── samples.ts             # 3 curated landmark papers
└── types/
    └── paper.ts               # Strict TypeScript domain contracts
```

---

## Verification

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Add `GEMINI_API_KEY` in **Project Settings → Environment Variables** (optional — BYOK & curated instant previews work even without a server key).
4. Deploy.

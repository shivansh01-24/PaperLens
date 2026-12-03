# PaperLens — Implementation Plan

## Understanding Summary & Lock

- **What is being built**: **PaperLens**, an interactive research paper & technical document synthesizer powered by the **Google Gemini API** (`@google/genai`).
- **Why it exists**: Built for **MLH HackDays LPU** targeting the **Best Use of the Google Gemini API** prize (submission deadline: 9:00 PM IST).
- **Who it is for**: Students, researchers, and developers who want to turn dense PDFs, arXiv papers, or technical notes into clear, structured, multi-depth understanding.
- **UI Direction**: Spacious, crisp, editorial light-mode minimalist interface (warm white canvas `#FAFAFA` / `#FFFFFF`, generous whitespace, 1px hairline borders `#E2E8F0`, dark slate typography, subtle cobalt/indigo Gemini accent, zero visual clutter).
- **Key Constraints**:
  - Must be buildable, verified, GitHub-ready, and Vercel-deployable well before **9:00 PM IST**.
  - Hybrid Gemini auth: uses server-side `GEMINI_API_KEY` by default, supports optional user-supplied BYOK key in a clean Settings popover, and includes 3 curated landmark papers with instant fallback/one-click analysis.
  - Strictly uses the official `@google/genai` SDK (`gemini-2.5-flash`) with multimodal PDF upload (`inlineData` / base64), `responseSchema` structured JSON outputs, and streaming `generateContentStream` for grounded Q&A.
- **Explicit Non-Goals**:
  - User accounts, database persistence, payment/billing, or multi-user real-time collaboration.
  - Heavy LaTeX server rendering pipelines or external vector databases (Gemini's long context handles full papers directly).

### Assumptions & Non-Functional Requirements
- **Performance**: Initial page load < 1s; streaming Q&A starts rendering tokens immediately; structured synthesis completes in ~5–12s via `gemini-2.5-flash`.
- **Security & Privacy**: Server-side `GEMINI_API_KEY` never leaves Next.js Route Handlers; optional BYOK key stays in browser `sessionStorage` and is forwarded only per-request over HTTPS to `/api/*` (never logged or persisted). Input size guarded (PDF <= 15 MB, text <= 150k chars).
- **Reliability**: Graceful error states with actionable messages; curated sample papers include rich pre-computed fallback previews if no API key is configured yet, while running live Gemini calls whenever a key is present.

---

## GRAVITAS Policy Record

```json
{
  "planning": "compact",
  "context_depth": "dependency",
  "verification_depth": "impact",
  "delegation": "DeepCoder",
  "reason_codes": ["greenfield-fullstack-app", "deadline-critical", "multiple-modules"]
}
```

---

## Architecture & Scope

### In Scope
1. **Next.js 15/16 App Router + TypeScript + Tailwind CSS + `@google/genai`**
2. **Ingestion Studio (Landing & Input Bar)**:
   - Drag-and-drop PDF upload (parsed natively via Gemini multimodal `inlineData` + optional text fallback).
   - Paste arXiv URL (server-side abstract/HTML/PDF fetch from `arxiv.org` with safe validation) or raw paper text.
   - 3 Curated Sample Papers (*Attention Is All You Need*, *Retrieval-Augmented Generation (RAG)*, *Constitutional AI*) for instant 1-click exploration.
3. **4-Module Editorial Synthesis Workspace**:
   - **Module 1 — Multi-Depth Brief & Key Claims**: Clean switcher between *Executive Brief*, *Technical Deep-Dive*, and *ELI5 Intuition* + structured Core Thesis, Key Contributions, and Important Metrics/Results.
   - **Module 2 — Interactive Concept Map**: Gemini-generated architecture/concept graph (`nodes` + `edges` structured schema) rendered as a crisp, spacious, interactive SVG diagram with node inspection details.
   - **Module 3 — Methodology, Critique & Study Flashcards**: Method breakdown, Assumptions & Limitations critique cards, and interactive flip/self-test Flashcards & Quiz questions.
   - **Module 4 — Grounded "Ask the Paper" Streaming Q&A**: Side-drawer or split panel streaming answers grounded strictly in the paper, with clickable suggested follow-up questions.
4. **Polish & Submission Readiness**:
   - Export Synthesis as clean `.md` brief.
   - Settings popover for optional BYOK Gemini API key (with clear Live vs. Demo badge).
   - `README.md` with setup, architecture, and screenshots/instructions.
   - `SUBMISSION.md` with copy-paste ready MLH Submission Page fields (`Project Name`, `Description`, `Technologies Used`, `AI Your Project Calls`, `Source Code`, `Live Demo Link`).
   - Production build verification, lint/typecheck, browser UI verification, Git repo initialized, and Vercel deployment readiness.

### Out of Scope
- OAuth login, PostgreSQL/MongoDB storage, PDF annotation canvas drawing, or multi-paper library syncing.

---

## Proposed File Structure

- `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`
- `.env.example`, `.gitignore`
- `src/app/layout.tsx` — Editorial font pairing (`Plus Jakarta Sans` / `Inter` + `Instrument Serif` + `JetBrains Mono`), clean metadata
- `src/app/globals.css` — Spacious light-mode design tokens & hairline surface utilities
- `src/app/page.tsx` — Main PaperLens workspace orchestrator
- `src/app/api/analyze/route.ts` — Gemini `@google/genai` multimodal PDF/text/arXiv structured synthesis (`responseSchema`)
- `src/app/api/chat/route.ts` — Gemini `@google/genai` streaming grounded Q&A (`generateContentStream`)
- `src/app/api/health/route.ts` — Safe status check (reports whether server `GEMINI_API_KEY` is configured, never exposes key)
- `src/lib/gemini.ts` — Shared `@google/genai` client factory, Zod/TypeScript schemas, and Gemini `responseSchema` definition
- `src/lib/samples.ts` — 3 curated landmark research papers (metadata, full excerpt/context, and pre-computed demo fallback)
- `src/lib/arxiv.ts` — Safe arXiv ID/URL parser & fetcher
- `src/types/paper.ts` — Strict TypeScript types for `PaperAnalysis`, `ConceptNode`, `ConceptEdge`, `Flashcard`, `ChatMessage`
- `src/components/Header.tsx` — Minimal top bar (Brand, Demo/Live status pill, Export MD button, API Key Settings popover)
- `src/components/IngestionHero.tsx` — Spacious editorial hero, unified PDF/arXiv/Text input card, sample paper pills
- `src/components/SynthesisWorkspace.tsx` — Clean 4-tab / sectioned reading layout with Depth Switcher
- `src/components/ConceptMap.tsx` — Crisp interactive SVG concept/architecture graph with node detail inspector
- `src/components/CritiqueAndStudy.tsx` — Methodology, Strengths/Limitations critique, and interactive Flashcards/Quiz
- `src/components/AskPaperPanel.tsx` — Streaming grounded Q&A drawer/panel with starter prompts
- `README.md` & `SUBMISSION.md` — Complete repo docs and MLH HackDays LPU submission copy

---

## Action Items

- [ ] Run `modern-web-guidance` checks for accessible tabs/popovers/file dropzone/SVG semantics before UI implementation.
- [ ] Scaffold Next.js App Router + TypeScript + Tailwind v4 + `@google/genai` + `lucide-react` in `c:\Users\shiva\Desktop\aws-re`.
- [ ] Implement `src/types/paper.ts`, `src/lib/gemini.ts`, `src/lib/arxiv.ts`, and `src/lib/samples.ts` with strict schemas and 3 curated papers.
- [ ] Implement `/api/health`, `/api/analyze` (PDF `inlineData`, arXiv fetch, raw text -> Gemini structured JSON), and `/api/chat` (streaming Q&A).
- [ ] Build the spacious editorial light-mode UI (`Header`, `IngestionHero`, `SynthesisWorkspace`, `ConceptMap`, `CritiqueAndStudy`, `AskPaperPanel`) and Markdown export.
- [ ] Run `npm run typecheck` / `tsc --noEmit`, `npm run lint`, and `npm run build` — verify zero errors.
- [ ] Start local dev/prod server and verify full UI, responsive layout, sample paper mode, and API routes end-to-end.
- [ ] Initialize `git` repo with clean commit, create `README.md` & `SUBMISSION.md`, and deploy to Vercel (or guide auth if login/GitHub remote is needed).

---

## Verification Plan

1. **Static & Build Checks**: `npx tsc --noEmit`, `npm run lint`, and `npm run build` must exit `0`.
2. **API Smoke Tests**: Verify `/api/health` returns valid status JSON; verify `/api/analyze` and `/api/chat` handle validation, demo/live requests, and error responses cleanly.
3. **Visual & Interactive Verification**: Inspect rendered app in browser at desktop & mobile widths to confirm spacious editorial layout, depth switching, interactive SVG concept map, flashcard flipping, streaming Q&A, and Markdown export.

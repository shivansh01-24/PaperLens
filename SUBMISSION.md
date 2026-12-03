# MLH HackDays LPU — Submission Copy-Paste Sheet

Use these exact fields on the **MLH Submission Page** before **9:00 PM IST**.

---

## Project Name *
```text
PaperLens
```

## Source Code *
*(Replace with your public GitHub repository URL after pushing)*
```text
https://github.com/<your-username>/paperlens
```

## Description
```text
PaperLens turns dense research PDFs, arXiv links, and technical manuscripts into a spacious, editorial reading workspace powered by the Google Gemini API.

Instead of skimming 30-page PDFs linearly, students and researchers get four structured lenses on any paper:
1. Multi-Depth Briefs — Switch seamlessly between ELI5 Intuition (with everyday analogies), Executive Brief, and Technical Deep-Dive alongside key empirical metrics.
2. Interactive Concept Map — Gemini generates a structured directed graph of mechanisms and architecture components, rendered as an interactive SVG diagram with node-level inspection.
3. Methodology, Peer-Style Critique & Flashcards — Step-by-step pipeline breakdown, strengths/limitations/assumptions review, and interactive comprehension flashcards.
4. Grounded "Ask the Paper" Streaming Q&A — Real-time streaming answers grounded strictly in the paper's context.

Built with Next.js App Router, TypeScript, Tailwind CSS, and the official @google/genai SDK (gemini-3.8-flash) using native multimodal PDF ingestion, JSON Schema structured outputs, and streaming responses. Includes 3 curated landmark papers for instant zero-setup exploration plus hybrid server/BYOK Gemini API support and one-click Markdown export.
```

## Technologies Used *
```text
Next.js, React, TypeScript, Tailwind CSS, Google Gemini API (@google/genai), Zod, Lucide Icons, Vercel
```

## AI Your Project Calls
```text
Google Gemini API (@google/genai SDK, gemini-3.8-flash via Interactions API for multimodal PDF understanding, structured JSON output, and streaming Q&A)
```

## Live Demo Link
*(Paste your deployed Vercel URL here after `vercel --prod`)*
```text
https://<your-project>.vercel.app
```

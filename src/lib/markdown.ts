import type { PaperAnalysis } from "@/types/paper";

export function analysisToMarkdown(paper: PaperAnalysis): string {
  const lines: string[] = [
    `# ${paper.title}`,
    "",
    `**Authors:** ${paper.authors.join(", ")}`,
    `**Year / Venue:** ${paper.year} · ${paper.venue}`,
    `**Source:** ${paper.sourceLabel}${paper.sourceUrl ? ` (${paper.sourceUrl})` : ""}`,
    "",
    `> ${paper.oneLineHook}`,
    "",
    "## Executive Brief",
    paper.briefs.executive.summary,
    "",
    `**Why it matters:** ${paper.briefs.executive.whyItMatters}`,
    "",
    ...paper.briefs.executive.takeaways.map((t) => `- ${t}`),
    "",
    "## Intuition (ELI5)",
    paper.briefs.eli5.summary,
    "",
    `**Analogy:** ${paper.briefs.eli5.analogy}`,
    "",
    "## Technical Deep-Dive",
    paper.briefs.technical.summary,
    "",
    `**Architecture Notes:** ${paper.briefs.technical.architectureNotes}`,
    "",
    "### Key Mechanisms",
    ...paper.briefs.technical.keyMechanisms.map((m) => `- ${m}`),
    "",
    "## Key Metrics",
    ...paper.keyMetrics.map((m) => `- **${m.label}**: ${m.value} — ${m.context}`),
    "",
    "## Methodology Pipeline",
    ...paper.methodology.pipelineSteps.map(
      (s) => `${s.step}. **${s.title}** — ${s.detail}`
    ),
    "",
    "## Critical Review",
    "### Strengths",
    ...paper.critique.strengths.map((s) => `- ${s}`),
    "",
    "### Limitations",
    ...paper.critique.limitations.map((l) => `- ${l}`),
    "",
    "### Core Assumptions",
    ...paper.critique.assumptions.map((a) => `- ${a}`),
    "",
    "## Study Flashcards",
    ...paper.flashcards.map(
      (fc, idx) => `${idx + 1}. **Q:** ${fc.front}\n   **A:** ${fc.back}`
    ),
    "",
    "---",
    `*Synthesized with PaperLens (${paper.model})*`,
  ];

  return lines.join("\n");
}

export type DepthLevel = "eli5" | "executive" | "technical";

export type ConceptCategory =
  | "input"
  | "mechanism"
  | "architecture"
  | "output"
  | "evaluation";

export interface ConceptNode {
  id: string;
  label: string;
  category: ConceptCategory;
  description: string;
  importance: "core" | "supporting";
  layer: number; // 0 = input/problem, 1 = core mechanism, 2 = architecture/synthesis, 3 = output/evaluation
}

export interface ConceptEdge {
  from: string;
  to: string;
  label: string;
}

export interface KeyMetric {
  label: string;
  value: string;
  context: string;
}

export interface PipelineStep {
  step: string;
  title: string;
  detail: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  difficulty: "Core" | "Deep";
}

export interface PaperAnalysis {
  id: string;
  title: string;
  authors: string[];
  year: string;
  venue: string;
  sourceLabel: string;
  sourceUrl?: string;
  mode: "live" | "demo";
  model: string;
  readingTimeMinutes: number;
  oneLineHook: string;
  briefs: {
    eli5: {
      summary: string;
      analogy: string;
      takeaways: string[];
    };
    executive: {
      summary: string;
      whyItMatters: string;
      takeaways: string[];
    };
    technical: {
      summary: string;
      architectureNotes: string;
      keyMechanisms: string[];
      takeaways: string[];
    };
  };
  keyMetrics: KeyMetric[];
  conceptMap: {
    summary: string;
    nodes: ConceptNode[];
    edges: ConceptEdge[];
  };
  methodology: {
    pipelineSteps: PipelineStep[];
    datasetsOrBenchmarks: string[];
  };
  critique: {
    strengths: string[];
    limitations: string[];
    assumptions: string[];
    openQuestions: string[];
  };
  flashcards: Flashcard[];
  suggestedQuestions: string[];
  paperContext: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "live" | "demo";
}

export interface AnalyzeInputPayload {
  kind: "sample" | "text" | "arxiv" | "pdf";
  sampleId?: string;
  text?: string;
  arxivUrl?: string;
  fileName?: string;
  mimeType?: string;
  base64Data?: string;
}

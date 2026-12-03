import type { PaperAnalysis } from "@/types/paper";

export interface SamplePaperMeta {
  id: string;
  shortTitle: string;
  subtitle: string;
  arxivId: string;
  year: string;
  tag: string;
  sourceUrl: string;
  analysis: PaperAnalysis;
}

export const SAMPLE_PAPERS: SamplePaperMeta[] = [
  {
    id: "transformer-attention",
    shortTitle: "Attention Is All You Need",
    subtitle: "Vaswani et al. · NeurIPS 2017",
    arxivId: "1706.03762",
    year: "2017",
    tag: "Architecture",
    sourceUrl: "https://arxiv.org/abs/1706.03762",
    analysis: {
      id: "transformer-attention",
      title: "Attention Is All You Need",
      authors: [
        "Ashish Vaswani",
        "Noam Shazeer",
        "Niki Parmar",
        "Jakob Uszkoreit",
        "Llion Jones",
        "Aidan N. Gomez",
        "Lukasz Kaiser",
        "Illia Polosukhin",
      ],
      year: "2017",
      venue: "NeurIPS 2017",
      sourceLabel: "arXiv:1706.03762",
      sourceUrl: "https://arxiv.org/abs/1706.03762",
      mode: "demo",
      model: "curated-preview",
      readingTimeMinutes: 6,
      oneLineHook:
        "Replaces sequential recurrent layers with parallel multi-head self-attention, enabling massive scaling across modern language models.",
      briefs: {
        eli5: {
          summary:
            "Earlier translation models read a sentence one word at a time from left to right, making them slow and forgetful on long paragraphs. The Transformer looks at every word in the sentence simultaneously and draws direct connections between related words—like linking 'it' back to 'robot'—no matter how far apart they sit.",
          analogy:
            "Instead of reading a book through a tiny keyhole word-by-word, you spread the whole page on a desk and use colored highlighters to connect related ideas in one glance.",
          takeaways: [
            "Every word can attend directly to any other word in a single step.",
            "Removing step-by-step loops allows GPUs to process entire sequences in parallel.",
            "Positional signals preserve word order without needing sequential reading.",
          ],
        },
        executive: {
          summary:
            "This paper introduces the Transformer, an encoder-decoder sequence transduction architecture built solely on attention mechanisms without recurrence or convolution. By removing sequential hidden-state dependencies, training parallelizes across tokens while shortening the path length between distant dependencies to O(1) operations.",
          whyItMatters:
            "The Transformer became the foundational blueprint for GPT, Gemini, and modern multimodal foundation models because parallel training scales cleanly with dataset and compute growth.",
          takeaways: [
            "Achieved new state-of-the-art translation scores on WMT 2014 English-to-German and English-to-French with a fraction of prior compute.",
            "Multi-head attention projects queries, keys, and values into multiple subspaces so the model tracks syntax, coreference, and semantics concurrently.",
            "Residual connections and layer normalization stabilize deep 6-layer encoder and decoder stacks.",
          ],
        },
        technical: {
          summary:
            "The architecture composes N=6 stacked encoder and decoder blocks. Each block pairs multi-head scaled dot-product attention with position-wise two-layer feed-forward networks, wrapped in residual skip paths and LayerNorm. Decoder self-attention applies a causal upper-triangular mask to enforce autoregressive generation.",
          architectureNotes:
            "Scaled dot-product attention computes softmax((Q * K^T) / sqrt(d_k)) * V, dividing by sqrt(d_k) to prevent large dot products from pushing softmax into vanishing-gradient regions. Eight parallel heads (d_model=512, d_k=d_v=64) concatenate and linearly project back to model dimension.",
          keyMechanisms: [
            "Scaled Dot-Product Attention with 1/sqrt(d_k) variance stabilization",
            "Multi-Head Subspace Projections (h=8 parallel attention heads)",
            "Sinusoidal Positional Encodings injected into token embeddings",
            "Causal Decoder Masking + Encoder-Decoder Cross-Attention",
          ],
          takeaways: [
            "Per-layer complexity is O(n^2 * d) vs O(n * d^2) for RNNs, favoring sequences where n < d.",
            "Maximum path length between any two positions drops from O(n) in RNNs to O(1) in self-attention.",
            "Label smoothing (epsilon=0.1) improves BLEU score despite slightly hurting perplexity.",
          ],
        },
      },
      keyMetrics: [
        {
          label: "WMT14 EN-DE",
          value: "28.4 BLEU",
          context: "Surpassed prior ensembles by >2.0 BLEU points.",
        },
        {
          label: "WMT14 EN-FR",
          value: "41.8 BLEU",
          context: "Single model trained in 3.5 days on 8 P100 GPUs.",
        },
        {
          label: "Path Length",
          value: "O(1)",
          context: "Constant steps between any pair of sequence positions.",
        },
      ],
      conceptMap: {
        summary:
          "Flow from token embeddings and positional signals through multi-head attention blocks to autoregressive output probabilities.",
        nodes: [
          {
            id: "tokens",
            label: "Token Embeddings",
            category: "input",
            description: "Learned subword vector representations for source and target tokens.",
            importance: "core",
            layer: 0,
          },
          {
            id: "pos",
            label: "Positional Encoding",
            category: "input",
            description: "Sinusoidal waves added to embeddings to encode token order.",
            importance: "supporting",
            layer: 0,
          },
          {
            id: "qkv",
            label: "Q / K / V Projections",
            category: "mechanism",
            description: "Linear projections splitting representations into Query, Key, and Value matrices.",
            importance: "core",
            layer: 1,
          },
          {
            id: "mha",
            label: "Multi-Head Attention",
            category: "mechanism",
            description: "Parallel scaled dot-product attention across 8 distinct representation subspaces.",
            importance: "core",
            layer: 1,
          },
          {
            id: "ffn",
            label: "Feed-Forward & Norms",
            category: "architecture",
            description: "Position-wise MLP blocks combined with residual connections and LayerNorm.",
            importance: "supporting",
            layer: 2,
          },
          {
            id: "cross",
            label: "Masked Decoder & Cross-Attn",
            category: "architecture",
            description: "Autoregressive target attention conditioned on encoded source representations.",
            importance: "core",
            layer: 2,
          },
          {
            id: "softmax",
            label: "Next-Token Probabilities",
            category: "output",
            description: "Linear projection and softmax producing vocabulary distribution.",
            importance: "core",
            layer: 3,
          },
        ],
        edges: [
          { from: "tokens", to: "qkv", label: "embed" },
          { from: "pos", to: "qkv", label: "order signal" },
          { from: "qkv", to: "mha", label: "h=8 heads" },
          { from: "mha", to: "ffn", label: "residual add" },
          { from: "ffn", to: "cross", label: "encoder memory" },
          { from: "cross", to: "softmax", label: "decode logits" },
        ],
      },
      methodology: {
        pipelineSteps: [
          {
            step: "01",
            title: "Subword Tokenization & Embedding",
            detail: "Shared byte-pair encoding vocabulary of 37,000 tokens with weight tying across embeddings and output layer.",
          },
          {
            step: "02",
            title: "Encoder Context Mixing",
            detail: "Six bidirectional self-attention + FFN layers build contextual representations of the source sequence.",
          },
          {
            step: "03",
            title: "Autoregressive Decoding",
            detail: "Causal masked self-attention attends to generated prefix tokens while cross-attention queries encoder states.",
          },
          {
            step: "04",
            title: "Warmup Optimization",
            detail: "Adam optimizer paired with linear warmup for 4,000 steps followed by inverse square-root decay.",
          },
        ],
        datasetsOrBenchmarks: [
          "WMT 2014 English-German (4.5M sentence pairs)",
          "WMT 2014 English-French (36M sentence pairs)",
          "WSJ Constituency Parsing",
        ],
      },
      critique: {
        strengths: [
          "Eliminates recurrent bottlenecks, unlocking orders-of-magnitude faster hardware utilization.",
          "Clean, modular block structure scales predictably from millions to trillions of parameters.",
        ],
        limitations: [
          "Quadratic O(n^2) memory and compute scaling with sequence length limits raw context windows.",
          "Sinusoidal positional encodings extrapolate imperfectly compared with modern relative schemes (e.g., RoPE).",
        ],
        assumptions: [
          "Assumes target tasks benefit from dense all-to-all token interactions at every layer.",
          "Relies on large parallel corpora and specialized accelerator memory bandwidth.",
        ],
        openQuestions: [
          "How can sub-quadratic attention preserve exact long-range recall without hurting reasoning quality?",
          "Which layers specialize in factual storage versus dynamic contextual routing?",
        ],
      },
      flashcards: [
        {
          id: "fc-1",
          front: "Why does Scaled Dot-Product Attention divide QK^T by sqrt(d_k)?",
          back: "For large d_k, dot products grow large in magnitude, pushing softmax into regions with tiny gradients. Scaling by 1/sqrt(d_k) keeps variance at 1.",
          difficulty: "Core",
        },
        {
          id: "fc-2",
          front: "Why does the decoder need causal masking while the encoder does not?",
          back: "The encoder sees the full input sentence at once, whereas the decoder predicts token t+1 and must not peek at future ground-truth tokens during training.",
          difficulty: "Core",
        },
        {
          id: "fc-3",
          front: "When is self-attention faster per layer than an RNN?",
          back: "When sequence length n is smaller than representation dimension d (n < d), which holds for most sentence-level NLP workloads.",
          difficulty: "Deep",
        },
      ],
      suggestedQuestions: [
        "Why use multiple attention heads instead of a single large head?",
        "How do positional encodings convey relative word distance?",
        "What causes the quadratic memory bottleneck on long documents?",
      ],
      paperContext:
        "Paper: Attention Is All You Need (Vaswani et al., 2017, arXiv:1706.03762). Introduces the Transformer encoder-decoder architecture relying solely on multi-head scaled dot-product attention and position-wise feed-forward layers, removing recurrence and convolutions. Key details: N=6 layers, d_model=512, h=8 heads, d_k=d_v=64, d_ff=2048, sinusoidal positional encoding, causal decoder masking, Adam with 4000 warmup steps, label smoothing 0.1. Results: 28.4 BLEU on WMT14 EN-DE, 41.8 BLEU on WMT14 EN-FR trained in 3.5 days on 8 P100 GPUs. Tradeoff: O(1) path length and parallel training vs O(n^2) sequence length scaling.",
    },
  },
  {
    id: "rag-lewis",
    shortTitle: "Retrieval-Augmented Generation",
    subtitle: "Lewis et al. · NeurIPS 2020",
    arxivId: "2005.11401",
    year: "2020",
    tag: "Knowledge Systems",
    sourceUrl: "https://arxiv.org/abs/2005.11401",
    analysis: {
      id: "rag-lewis",
      title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
      authors: [
        "Patrick Lewis",
        "Ethan Perez",
        "Aleksandra Piktus",
        "Fabio Petroni",
        "Vladimir Karpukhin",
        "Naman Goyal",
        "Heinrich Küttler",
        "Mike Lewis",
        "Wen-tau Yih",
        "Tim Rocktäschel",
        "Sebastian Riedel",
        "Douwe Kiela",
      ],
      year: "2020",
      venue: "NeurIPS 2020",
      sourceLabel: "arXiv:2005.11401",
      sourceUrl: "https://arxiv.org/abs/2005.11401",
      mode: "demo",
      model: "curated-preview",
      readingTimeMinutes: 5,
      oneLineHook:
        "Pairs parametric seq2seq language models with a differentiable non-parametric Wikipedia index so answers stay grounded, verifiable, and updatable.",
      briefs: {
        eli5: {
          summary:
            "Standard AI models memorize facts inside their weights like taking a closed-book exam—if facts change or they forget, they guess. RAG gives the model an open-book search engine so it pulls relevant encyclopedia paragraphs first and writes answers based on what it just read.",
          analogy:
            "A closed-book test taker versus a researcher sitting in a library who pulls the exact reference folder before answering.",
          takeaways: [
            "Facts live in an external searchable index that can be swapped without retraining.",
            "Answers become more factual and less prone to confident hallucinations.",
            "The retriever and writer are trained together end-to-end.",
          ],
        },
        executive: {
          summary:
            "Lewis et al. combine pre-trained parametric memory (BART) with non-parametric memory (a dense vector index over Wikipedia queried by DPR) in a unified probabilistic model. The retriever fetches top-K passages per query, and the generator marginalizes across retrieved documents to produce grounded responses.",
          whyItMatters:
            "RAG became the dominant enterprise pattern for grounding LLMs in private, verifiable, and continuously changing documents without expensive model retraining.",
          takeaways: [
            "Hot-swapping the underlying knowledge index updates model answers immediately (e.g., changing world leaders).",
            "Outperformed purely parametric seq2seq models and retrieve-and-extract pipelines on open-domain QA.",
            "Introduces two marginalization variants: RAG-Sequence (document-level) and RAG-Token (per-token flexibility).",
          ],
        },
        technical: {
          summary:
            "RAG defines a latent-variable generative model p(y|x) over retrieved passages z from a MIPS (Maximum Inner Product Search) FAISS index. The query encoder and generator are fine-tuned jointly while keeping the document encoder fixed so the vector index does not need costly periodic recomputation.",
          architectureNotes:
            "Two decoding formulations are evaluated: RAG-Sequence conditions the entire output sequence on each retrieved passage and sums sequence probabilities; RAG-Token allows each generated token to attend to a different latent passage via per-step marginalization.",
          keyMechanisms: [
            "Dense Passage Retriever (DPR) bi-encoder for query/passage embeddings",
            "FAISS HNSW MIPS index over 21M 100-word Wikipedia chunks",
            "BART-large seq2seq generator conditioned on [query; passage]",
            "RAG-Sequence vs RAG-Token latent marginalization",
          ],
          takeaways: [
            "Keeping the document encoder frozen during fine-tuning avoids rebuilding millions of embeddings every gradient step.",
            "RAG-Token excels at multi-source synthesis tasks like Jeopardy question generation.",
            "Evaluations show stronger specificity and factuality in human assessments than closed-book BART.",
          ],
        },
      },
      keyMetrics: [
        {
          label: "Natural Questions",
          value: "44.5 EM",
          context: "Strong open-domain exact match without extractive span limits.",
        },
        {
          label: "Index Scale",
          value: "21M Passages",
          context: "Dense 768-d vectors indexed via FAISS MIPS.",
        },
        {
          label: "Knowledge Update",
          value: "Zero Retrain",
          context: "Swap Wikipedia snapshot index to update world facts.",
        },
      ],
      conceptMap: {
        summary:
          "Hybrid memory pipeline combining a dense bi-encoder retriever with a seq2seq generator via latent document marginalization.",
        nodes: [
          {
            id: "query",
            label: "User Query (x)",
            category: "input",
            description: "Natural-language question or prompt entering the system.",
            importance: "core",
            layer: 0,
          },
          {
            id: "qenc",
            label: "Query Encoder (DPR)",
            category: "mechanism",
            description: "Trainable BERT encoder mapping the query to a dense vector.",
            importance: "core",
            layer: 1,
          },
          {
            id: "index",
            label: "Non-Parametric Index",
            category: "architecture",
            description: "Frozen 21M Wikipedia chunk vectors queried via FAISS MIPS.",
            importance: "core",
            layer: 1,
          },
          {
            id: "topk",
            label: "Top-K Passages (z)",
            category: "mechanism",
            description: "Highest-scoring documents with prior retrieval probabilities p(z|x).",
            importance: "supporting",
            layer: 2,
          },
          {
            id: "bart",
            label: "BART Generator",
            category: "architecture",
            description: "Parametric seq2seq model generating conditioned on query + passage.",
            importance: "core",
            layer: 2,
          },
          {
            id: "marginal",
            label: "Marginalized Answer",
            category: "output",
            description: "Grounded output weighted across latent passages (Sequence or Token mode).",
            importance: "core",
            layer: 3,
          },
        ],
        edges: [
          { from: "query", to: "qenc", label: "encode" },
          { from: "qenc", to: "index", label: "MIPS search" },
          { from: "index", to: "topk", label: "top-K" },
          { from: "query", to: "bart", label: "prompt" },
          { from: "topk", to: "bart", label: "grounding" },
          { from: "bart", to: "marginal", label: "sum p(z|x)p(y|x,z)" },
        ],
      },
      methodology: {
        pipelineSteps: [
          {
            step: "01",
            title: "Corpus Chunking & Indexing",
            detail: "Split Wikipedia into 21M 100-word passages and pre-compute dense vectors with a DPR document encoder.",
          },
          {
            step: "02",
            title: "Differentiable Top-K Retrieval",
            detail: "Encode query at runtime and retrieve top-5 or top-10 nearest passages via FAISS.",
          },
          {
            step: "03",
            title: "Joint End-to-End Fine-Tuning",
            detail: "Backpropagate generation loss through query encoder and BART generator while keeping document index fixed.",
          },
          {
            step: "04",
            title: "Latency-Aware Decoding",
            detail: "Use fast decoding for RAG-Sequence or beam search with combined marginal probabilities for RAG-Token.",
          },
        ],
        datasetsOrBenchmarks: [
          "Natural Questions & TriviaQA",
          "WebQuestions & CuratedTrec",
          "FEVER Fact Verification & MS-MARCO",
        ],
      },
      critique: {
        strengths: [
          "Separates reasoning weights from mutable factual knowledge, solving stale-training-data drift.",
          "Provides inspectable source passages that improve user trust and provenance.",
        ],
        limitations: [
          "Retrieval errors propagate: if top-K misses the right chunk, generation degrades.",
          "Fixed 100-word chunking can sever context across paragraph boundaries.",
        ],
        assumptions: [
          "Assumes a dense bi-encoder inner product accurately captures domain relevance without re-ranking.",
          "Freezes the document encoder during training, preventing index-side adaptation.",
        ],
        openQuestions: [
          "When should models rely on long-context direct ingestion versus sparse/dense retrieval?",
          "How can systems detect when retrieved evidence contradicts parametric priors?",
        ],
      },
      flashcards: [
        {
          id: "rag-1",
          front: "How do RAG-Sequence and RAG-Token differ?",
          back: "RAG-Sequence uses the same retrieved document for the entire generated answer, while RAG-Token can draw from a different document at each generated token.",
          difficulty: "Core",
        },
        {
          id: "rag-2",
          front: "Why did the authors freeze the document encoder during fine-tuning?",
          back: "Updating the document encoder would require re-encoding and re-indexing all 21 million Wikipedia passages repeatedly, which is computationally prohibitive.",
          difficulty: "Deep",
        },
        {
          id: "rag-3",
          front: "How was knowledge freshness demonstrated in the paper?",
          back: "Swapping a 2016 Wikipedia index for a 2018 index updated answers about current world leaders without modifying a single model weight.",
          difficulty: "Core",
        },
      ],
      suggestedQuestions: [
        "Why does RAG freeze the document encoder during training?",
        "When should I pick RAG-Token over RAG-Sequence?",
        "How does RAG compare to putting a whole document into Gemini's 1M context window?",
      ],
      paperContext:
        "Paper: Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks (Lewis et al., 2020, arXiv:2005.11401). Combines parametric BART-large generator with non-parametric DPR + FAISS MIPS index over 21M 100-word Wikipedia chunks. Variants: RAG-Sequence (sequence-level latent marginalization) and RAG-Token (per-token latent marginalization). Query encoder + generator fine-tuned jointly; document encoder kept fixed. Evaluates on Natural Questions (44.5 EM), TriviaQA, FEVER, MS-MARCO, and Jeopardy question generation.",
    },
  },
  {
    id: "constitutional-ai",
    shortTitle: "Constitutional AI",
    subtitle: "Bai et al. · Anthropic 2022",
    arxivId: "2212.08073",
    year: "2022",
    tag: "AI Alignment",
    sourceUrl: "https://arxiv.org/abs/2212.08073",
    analysis: {
      id: "constitutional-ai",
      title: "Constitutional AI: Harmlessness from AI Feedback",
      authors: [
        "Yuntao Bai",
        "Saurav Kadavath",
        "Sandipan Kundu",
        "Amanda Askell",
        "Jackson Kernion",
        "Andy Jones",
        "Anna Chen",
        "Anna Goldie",
        "Azalia Mirhoseini",
        "Cameron McKinnon",
      ],
      year: "2022",
      venue: "arXiv Preprint 2022",
      sourceLabel: "arXiv:2212.08073",
      sourceUrl: "https://arxiv.org/abs/2212.08073",
      mode: "demo",
      model: "curated-preview",
      readingTimeMinutes: 5,
      oneLineHook:
        "Replaces costly human harm labeling with a transparent written constitution so an AI critiques, revises, and preference-ranks its own outputs (RLAIF).",
      briefs: {
        eli5: {
          summary:
            "Teaching an AI to be helpful and safe usually requires thousands of humans reading toxic examples and grading them one by one. Constitutional AI gives the model a short written rulebook—a constitution—and trains the AI to check its own drafts against those rules and rewrite any problematic answers before learning from the improved version.",
          analogy:
            "Instead of a teacher grading every rough draft by hand, students get a clear rubric and practice critiquing and polishing their own essays before turning them in.",
          takeaways: [
            "Safety rules become explicit, inspectable text instead of hidden inside crowdworker preferences.",
            "The model generates its own self-critiques and revisions in Stage 1.",
            "In Stage 2, AI-generated preference pairs replace human harmlessness labels (RLAIF).",
          ],
        },
        executive: {
          summary:
            "Constitutional AI (CAI) introduces a two-stage alignment pipeline—Supervised Learning from self-critique/revision followed by Reinforcement Learning from AI Feedback (RLAIF)—governed by an explicit list of natural-language principles. It achieves high harmlessness without making the model overly evasive on benign sensitive prompts.",
          whyItMatters:
            "CAI makes alignment policies auditable, dramatically cuts human exposure to harmful training content, and establishes scalable synthetic feedback loops for frontier models.",
          takeaways: [
            "Shifts alignment control from opaque crowd-rater heuristics to a concise, editable constitution.",
            "Preserves helpfulness while reducing harmful outputs compared with standard human-only RLHF.",
            "Chain-of-thought reasoning during AI critique improves alignment judgment quality.",
          ],
        },
        technical: {
          summary:
            "CAI operates in two phases. First (SL-CAI), a helpful-only RLHF model generates responses to red-team prompts, then iteratively critiques and revises those responses using randomly sampled constitutional principles; the model is fine-tuned on the final revisions. Second (RL-CAI), the SL-CAI model generates response pairs, an AI evaluator scores which better upholds a constitutional principle (using log-probabilities + CoT), and a preference model + PPO policy is trained on combined human helpfulness and AI harmlessness labels.",
          architectureNotes:
            "By eliciting chain-of-thought reasoning before extracting preference log-odds, the feedback model resolves nuanced edge cases (such as distinguishing benign educational queries from genuinely dangerous instructions), pushing the Pareto frontier of helpfulness vs. harmlessness outward.",
          keyMechanisms: [
            "Iterative Critique-Revision Loop (SL-CAI)",
            "Constitutional Principle Sampling",
            "Chain-of-Thought RLAIF Preference Labeling",
            "Joint Helpfulness (Human) + Harmlessness (AI) PPO Training",
          ],
          takeaways: [
            "Using AI-only harmlessness labels reduces evasive boilerplate refusals compared to human RLHF.",
            "Preference model calibration using log-probability normalization stabilizes RL rewards.",
            "Principles can be edited rapidly to steer tone, neutrality, or domain safety.",
          ],
        },
      },
      keyMetrics: [
        {
          label: "Human Harm Labels",
          value: "0 Required",
          context: "Harmlessness preference data comes entirely from AI feedback.",
        },
        {
          label: "Pipeline Stages",
          value: "2 Phases",
          context: "SL-CAI (Critique/Revision) followed by RL-CAI (PPO).",
        },
        {
          label: "Pareto Frontier",
          value: "Higher HH",
          context: "More harmless without sacrificing helpfulness or becoming preachy.",
        },
      ],
      conceptMap: {
        summary:
          "Two-stage alignment loop combining self-critique supervised fine-tuning with AI-judged preference reinforcement learning.",
        nodes: [
          {
            id: "constitution",
            label: "Written Constitution",
            category: "input",
            description: "Concise natural-language principles defining safe, respectful behavior.",
            importance: "core",
            layer: 0,
          },
          {
            id: "redteam",
            label: "Red-Team Prompts",
            category: "input",
            description: "Adversarial queries probing edge-case harms and refusal balance.",
            importance: "supporting",
            layer: 0,
          },
          {
            id: "critique",
            label: "Self-Critique & Revision",
            category: "mechanism",
            description: "Model inspects its draft against a sampled principle and rewrites it.",
            importance: "core",
            layer: 1,
          },
          {
            id: "slcai",
            label: "SL-CAI Fine-Tuning",
            category: "architecture",
            description: "Supervised learning on clean revised responses to shift base behavior.",
            importance: "core",
            layer: 2,
          },
          {
            id: "rlaif",
            label: "CoT AI Preference Judge",
            category: "mechanism",
            description: "AI ranks response pairs against constitutional principles using CoT.",
            importance: "core",
            layer: 2,
          },
          {
            id: "rlcai",
            label: "RL-CAI Policy (PPO)",
            category: "output",
            description: "Final helpful and non-evasive harmless assistant policy.",
            importance: "core",
            layer: 3,
          },
        ],
        edges: [
          { from: "redteam", to: "critique", label: "initial draft" },
          { from: "constitution", to: "critique", label: "sample rule" },
          { from: "critique", to: "slcai", label: "revised targets" },
          { from: "slcai", to: "rlaif", label: "response pairs" },
          { from: "constitution", to: "rlaif", label: "evaluate" },
          { from: "rlaif", to: "rlcai", label: "preference reward" },
        ],
      },
      methodology: {
        pipelineSteps: [
          {
            step: "01",
            title: "Generate & Self-Critique (SL-CAI)",
            detail: "Prompt a helpful model with adversarial inputs, sample a constitutional rule, and run 1–4 critique-revision rounds.",
          },
          {
            step: "02",
            title: "Supervised Warm-Start",
            detail: "Fine-tune the pre-trained model on the final revised dialogues to anchor harmless priors.",
          },
          {
            step: "03",
            title: "AI Preference Comparison (RLAIF)",
            detail: "Sample two completions from SL-CAI and ask an AI judge with chain-of-thought which better satisfies the principle.",
          },
          {
            step: "04",
            title: "Preference Model & PPO",
            detail: "Train a reward model on human helpfulness + AI harmlessness pairs and optimize policy via PPO.",
          },
        ],
        datasetsOrBenchmarks: [
          "Anthropic Red-Teaming & Helpfulness Prompts",
          "Human-judged Helpfulness vs. Harmlessness Elo Evaluations",
          "Evasiveness & Non-Refusal Checks",
        ],
      },
      critique: {
        strengths: [
          "Makes normative alignment choices transparent and inspectable via a short list of written principles.",
          "Eliminates the need for human annotators to grade thousands of toxic generations.",
        ],
        limitations: [
          "Depends on the base model already having strong language comprehension to apply principles accurately.",
          "Who authors the constitution—and how competing principles are weighted—remains a governance challenge.",
        ],
        assumptions: [
          "Assumes model self-critique is reliable enough to spot subtle harms that surface-level filters miss.",
          "Assumes helpfulness and harmlessness can be cleanly combined in a single scalar reward signal.",
        ],
        openQuestions: [
          "How can diverse user communities participate in drafting or customizing constitutions?",
          "Can recursive AI oversight remain reliable when models exceed human evaluation capacity?",
        ],
      },
      flashcards: [
        {
          id: "cai-1",
          front: "What are the two main stages of Constitutional AI?",
          back: "Stage 1 is Supervised Learning (SL-CAI) using self-critique and revision; Stage 2 is Reinforcement Learning from AI Feedback (RL-CAI / RLAIF).",
          difficulty: "Core",
        },
        {
          id: "cai-2",
          front: "Why does CAI use Chain-of-Thought during AI preference labeling?",
          back: "Asking the AI evaluator to reason step-by-step before outputting a preference probability improves judgment accuracy on nuanced edge cases.",
          difficulty: "Deep",
        },
        {
          id: "cai-3",
          front: "How did CAI improve over human-labeled harmlessness RLHF on benign edge prompts?",
          back: "It drastically reduced preachy, evasive boilerplate refusals while maintaining or improving actual harmlessness scores.",
          difficulty: "Core",
        },
      ],
      suggestedQuestions: [
        "How does RLAIF differ from standard RLHF?",
        "Why run SL-CAI before starting RL-CAI?",
        "How does chain-of-thought help the preference judge?",
      ],
      paperContext:
        "Paper: Constitutional AI: Harmlessness from AI Feedback (Bai et al., 2022, arXiv:2212.08073). Proposes a two-stage alignment method governed by a written constitution. Stage 1 (SL-CAI): helpful model answers red-team prompts, critiques and revises its outputs using sampled principles, and fine-tunes on revisions. Stage 2 (RL-CAI): SL-CAI produces response pairs, an AI evaluator with chain-of-thought ranks harmlessness against constitutional rules (RLAIF), combined with human helpfulness pairs to train a preference model and PPO policy. Outcome: zero human harmlessness labels, less evasive refusals, transparent rules.",
    },
  },
];

export function getSampleById(id: string): SamplePaperMeta | undefined {
  return SAMPLE_PAPERS.find((sample) => sample.id === id);
}

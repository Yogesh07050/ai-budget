import type { ToolMeta, ToolCategory, ToolCategoryId } from "@/lib/types";

export const TOOL_CATEGORIES: ToolCategory[] = [
  { id: "cost", name: "Cost & Budget", description: "What your AI application will cost to run." },
  { id: "llm", name: "Tokens & Models", description: "Tokenization, context windows, and model choice." },
  { id: "rag", name: "RAG & Embeddings", description: "Chunking, embeddings, and vector storage." },
  { id: "infra", name: "Infrastructure", description: "GPUs, self-hosting, rate limits, and latency." },
  { id: "ml", name: "ML Metrics", description: "Classification and regression evaluation." },
];

export const TOOLS: ToolMeta[] = [
  // --- Cost & budget -----------------------------------------------------
  {
    slug: "llm-cost-calculator",
    name: "LLM Cost Calculator",
    shortName: "LLM Cost",
    description: "Estimate API costs for LLM requests across providers and models.",
    category: "cost",
  },
  {
    slug: "invoice-analyzer",
    name: "AI Invoice Analyzer",
    shortName: "Invoice Analyzer",
    description: "Paste your usage export and see where the money actually went — plus what would cut it.",
    category: "cost",
    isNew: true,
  },
  {
    slug: "what-can-i-build",
    name: "What Can I Build For My Budget?",
    shortName: "Budget → Capability",
    description: "Enter a monthly budget and see what you can actually ship with it.",
    category: "cost",
    isNew: true,
  },
  {
    slug: "agent-cost-calculator",
    name: "AI Agent Cost Calculator",
    shortName: "Agent Cost",
    description: "Model the quadratic cost of multi-step agents that re-send context each turn.",
    category: "cost",
    isNew: true,
  },
  {
    slug: "prompt-caching-calculator",
    name: "Prompt Caching & Batch Savings",
    shortName: "Caching Savings",
    description: "See how much prompt caching and batch APIs actually cut your bill.",
    category: "cost",
    isNew: true,
  },
  {
    slug: "model-router-calculator",
    name: "Model Router Calculator",
    shortName: "Model Router",
    description: "Blend cheap and frontier models across your traffic and see the saving.",
    category: "cost",
    isNew: true,
  },
  {
    slug: "ai-project-cost-calculator",
    name: "AI Project Cost Calculator",
    shortName: "Project Cost",
    description: "Estimate the full monthly operating cost of an AI application.",
    category: "cost",
  },
  {
    slug: "audio-cost-calculator",
    name: "Speech & Audio Cost Calculator",
    shortName: "Audio Cost",
    description: "Cost of transcription and text-to-speech for voice applications.",
    category: "cost",
    isNew: true,
  },
  {
    slug: "image-generation-cost-calculator",
    name: "Image Generation Cost Calculator",
    shortName: "Image Gen Cost",
    description: "Budget for DALL·E, Imagen, FLUX, and Stable Diffusion — including retries.",
    category: "cost",
    isNew: true,
  },

  // --- Tokens & models ---------------------------------------------------
  {
    slug: "tokenizer-playground",
    name: "Tokenizer Playground",
    shortName: "Tokenizer",
    description: "Count and visualise real tokens with the actual BPE tokenizer, in your browser.",
    category: "llm",
    isNew: true,
  },
  {
    slug: "token-calculator",
    name: "Token Calculator",
    shortName: "Token Calculator",
    description: "Estimate token usage from raw text before sending it to an LLM.",
    category: "llm",
  },
  {
    slug: "image-token-calculator",
    name: "Image Token Calculator",
    shortName: "Image Tokens",
    description: "Convert image dimensions to input tokens for GPT-4o, Claude, and Gemini.",
    category: "llm",
    isNew: true,
  },
  {
    slug: "tool-schema-token-calculator",
    name: "Tool Schema Token Calculator",
    shortName: "Tool Schema Tokens",
    description: "Measure the token tax your function definitions add to every single call.",
    category: "llm",
    isNew: true,
  },
  {
    slug: "model-comparison",
    name: "Model Comparison",
    shortName: "Model Comparison",
    description: "Compare LLM pricing and context windows side by side, for your own usage.",
    category: "llm",
  },
  {
    slug: "context-window-calculator",
    name: "Context Window Calculator",
    shortName: "Context Window",
    description: "See how much of a model's context window your prompt is using.",
    category: "llm",
  },

  // --- RAG & embeddings --------------------------------------------------
  {
    slug: "embedding-cost-calculator",
    name: "Embedding Cost Calculator",
    shortName: "Embedding Cost",
    description: "Estimate the cost of embedding a document set for retrieval.",
    category: "rag",
  },
  {
    slug: "rag-chunk-calculator",
    name: "RAG Chunk Calculator",
    shortName: "RAG Chunks",
    description: "Calculate chunk counts from document size, chunk size, and overlap.",
    category: "rag",
  },
  {
    slug: "vector-database-cost-calculator",
    name: "Vector Database Cost Calculator",
    shortName: "Vector DB Cost",
    description: "Compare Pinecone, Qdrant, Weaviate, and pgvector for your vector count.",
    category: "rag",
    isNew: true,
  },

  // --- Infrastructure ----------------------------------------------------
  {
    slug: "gpu-vram-calculator",
    name: "GPU VRAM Calculator",
    shortName: "GPU VRAM",
    description: "Work out whether a model fits on your GPU, including the KV cache.",
    category: "infra",
    isNew: true,
  },
  {
    slug: "self-hosting-vs-api",
    name: "Self-Hosting vs API Calculator",
    shortName: "Self-Host Break-Even",
    description: "Find the monthly volume where running your own GPU beats paying per token.",
    category: "infra",
    isNew: true,
  },
  {
    slug: "rate-limit-calculator",
    name: "Rate Limit & Latency Calculator",
    shortName: "Rate Limits",
    description: "Check whether your provider tier can serve your peak traffic.",
    category: "infra",
    isNew: true,
  },

  // --- ML metrics --------------------------------------------------------
  {
    slug: "confusion-matrix-calculator",
    name: "Confusion Matrix Calculator",
    shortName: "Confusion Matrix",
    description: "Calculate accuracy, precision, recall, F1, and related metrics.",
    category: "ml",
  },
  {
    slug: "regression-metrics-calculator",
    name: "Regression Metrics Calculator",
    shortName: "Regression Metrics",
    description: "Calculate MAE, MSE, RMSE, R², and MAPE from actual/predicted values.",
    category: "ml",
  },
];

export function getToolBySlug(slug: string): ToolMeta | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}

export function getToolsByCategory(category: ToolCategoryId): ToolMeta[] {
  return TOOLS.filter((tool) => tool.category === category);
}

export function getRelatedTools(slug: string, count = 3): ToolMeta[] {
  const current = getToolBySlug(slug);
  if (!current) return [];

  const sameCategory = TOOLS.filter(
    (tool) => tool.slug !== slug && tool.category === current.category
  );
  // Backfill from other categories so a small category still shows a full
  // set of onward links rather than a lonely single card.
  const others = TOOLS.filter(
    (tool) => tool.slug !== slug && tool.category !== current.category
  );

  return [...sameCategory, ...others].slice(0, count);
}

export const NEW_TOOLS = TOOLS.filter((tool) => tool.isNew);

import type { ToolMeta, ToolCategory } from "@/lib/types";

export const TOOL_CATEGORIES: ToolCategory[] = [
  { id: "llm", name: "LLM Tools", description: "Tokens, API costs, and context windows." },
  { id: "rag", name: "RAG Tools", description: "Embeddings, chunking, and RAG project costs." },
  { id: "ml", name: "ML Tools", description: "Classification and regression metrics." },
];

export const TOOLS: ToolMeta[] = [
  {
    slug: "token-calculator",
    name: "Token Calculator",
    shortName: "Token Calculator",
    description: "Estimate token usage from raw text before sending it to an LLM.",
    category: "llm",
  },
  {
    slug: "llm-cost-calculator",
    name: "LLM Cost Calculator",
    shortName: "LLM Cost Calculator",
    description: "Estimate API costs for LLM requests across providers and models.",
    category: "llm",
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
    shortName: "Context Window Calculator",
    description: "See how much of a model's context window your prompt is using.",
    category: "llm",
  },
  {
    slug: "embedding-cost-calculator",
    name: "Embedding Cost Calculator",
    shortName: "Embedding Cost Calculator",
    description: "Estimate the cost of embedding a document set for retrieval.",
    category: "rag",
  },
  {
    slug: "rag-chunk-calculator",
    name: "RAG Chunk Calculator",
    shortName: "RAG Chunk Calculator",
    description: "Calculate chunk counts from document size, chunk size, and overlap.",
    category: "rag",
  },
  {
    slug: "ai-project-cost-calculator",
    name: "AI Project Cost Calculator",
    shortName: "AI Project Cost Calculator",
    description: "Estimate the full monthly operating cost of an AI application.",
    category: "rag",
  },
  {
    slug: "confusion-matrix-calculator",
    name: "Confusion Matrix Calculator",
    shortName: "Confusion Matrix Calculator",
    description: "Calculate accuracy, precision, recall, F1, and related metrics.",
    category: "ml",
  },
  {
    slug: "regression-metrics-calculator",
    name: "Regression Metrics Calculator",
    shortName: "Regression Metrics Calculator",
    description: "Calculate MAE, MSE, RMSE, R², and MAPE from actual/predicted values.",
    category: "ml",
  },
];

export function getToolBySlug(slug: string): ToolMeta | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}

export function getToolsByCategory(category: ToolMeta["category"]): ToolMeta[] {
  return TOOLS.filter((tool) => tool.category === category);
}

export function getRelatedTools(slug: string, count = 3): ToolMeta[] {
  const current = getToolBySlug(slug);
  if (!current) return [];
  return TOOLS.filter((tool) => tool.slug !== slug && tool.category === current.category).slice(
    0,
    count
  );
}

import type { ArticleMeta } from "@/lib/types";

export const ARTICLES: ArticleMeta[] = [
  {
    slug: "what-are-llm-tokens",
    title: "What Are LLM Tokens?",
    description: "How tokenization works and why LLMs measure text in tokens, not characters.",
    category: "llm",
  },
  {
    slug: "how-llm-pricing-works",
    title: "How Does LLM API Pricing Work?",
    description: "How input/output token pricing works and what actually drives your bill.",
    category: "llm",
  },
  {
    slug: "context-windows-explained",
    title: "What Is a Context Window?",
    description: "What counts toward a model's context window and how usage adds up.",
    category: "llm",
  },
  {
    slug: "what-is-rag",
    title: "What Is RAG?",
    description: "How retrieval-augmented generation works and why applications use it.",
    category: "rag",
  },
  {
    slug: "embedding-cost-guide",
    title: "What Are Embeddings?",
    description: "What embeddings are, how embedding pricing works, and how costs scale.",
    category: "rag",
  },
  {
    slug: "rag-chunking-guide",
    title: "How RAG Chunking Works",
    description: "Why documents are split into chunks before retrieval, and how it's done.",
    category: "rag",
  },
  {
    slug: "choosing-chunk-size-and-overlap",
    title: "Choosing Chunk Size and Overlap",
    description: "Practical guidance for picking chunk size and overlap for your own documents.",
    category: "rag",
  },
  {
    slug: "how-much-does-a-rag-chatbot-cost",
    title: "How Much Does a RAG Chatbot Cost?",
    description: "A worked example combining LLM, embedding, and infrastructure cost for RAG.",
    category: "rag",
  },
  {
    slug: "precision-recall-f1-explained",
    title: "Precision vs Recall vs F1 Score",
    description: "What each classification metric measures and when to prioritize which one.",
    category: "ml",
  },
  {
    slug: "how-to-calculate-ai-application-costs",
    title: "How to Calculate AI Application Costs",
    description: "A framework for estimating the full monthly cost of an AI application.",
    category: "rag",
  },
];

export function getArticleBySlug(slug: string): ArticleMeta | undefined {
  return ARTICLES.find((article) => article.slug === slug);
}

export function getRelatedArticles(slug: string, count = 2): ArticleMeta[] {
  const current = getArticleBySlug(slug);
  if (!current) return [];
  return ARTICLES.filter(
    (article) => article.slug !== slug && article.category === current.category
  ).slice(0, count);
}

export function getArticlesByCategory(
  category: ArticleMeta["category"],
  excludeSlug?: string,
  count = 3
): ArticleMeta[] {
  return ARTICLES.filter(
    (article) => article.category === category && article.slug !== excludeSlug
  ).slice(0, count);
}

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
    slug: "embedding-cost-guide",
    title: "Embeddings Explained for Developers",
    description: "What embeddings are, how embedding pricing works, and how costs scale.",
    category: "rag",
  },
  {
    slug: "rag-chunking-guide",
    title: "What Is RAG Chunking? (Chunk Size and Overlap)",
    description: "How chunk size and overlap affect retrieval quality and embedding cost.",
    category: "rag",
  },
  {
    slug: "precision-recall-f1-explained",
    title: "Precision vs Recall vs F1 Score",
    description: "What each classification metric measures and when to prioritize which one.",
    category: "ml",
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

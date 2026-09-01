import type { ToolCategoryId } from "@/lib/types";

interface CategoryStyle {
  badge: string;
  dot: string;
  label: string;
}

export const CATEGORY_STYLES: Record<ToolCategoryId, CategoryStyle> = {
  cost: {
    label: "Cost & Budget",
    badge: "border-indigo-500/20 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
    dot: "bg-indigo-500",
  },
  llm: {
    label: "Tokens & Models",
    badge: "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",
    dot: "bg-blue-500",
  },
  rag: {
    label: "RAG & Embeddings",
    badge: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  infra: {
    label: "Infrastructure",
    badge: "border-violet-500/20 bg-violet-500/10 text-violet-700 dark:text-violet-400",
    dot: "bg-violet-500",
  },
  ml: {
    label: "ML Metrics",
    badge: "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
  },
};

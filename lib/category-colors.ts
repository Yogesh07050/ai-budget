import type { ToolMeta } from "@/lib/types";

type Category = ToolMeta["category"];

interface CategoryStyle {
  badge: string;
  dot: string;
  label: string;
}

export const CATEGORY_STYLES: Record<Category, CategoryStyle> = {
  llm: {
    label: "LLM Tools",
    badge: "border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400",
    dot: "bg-blue-500",
  },
  rag: {
    label: "RAG Tools",
    badge: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },
  ml: {
    label: "ML Tools",
    badge: "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
  },
};

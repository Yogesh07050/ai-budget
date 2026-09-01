import { RelatedLinks } from "@/components/tools/RelatedLinks";
import { getRelatedTools } from "@/lib/tools";
import { getArticlesByCategory } from "@/content/learn";
import type { ArticleMeta, ToolMeta, ToolCategoryId } from "@/lib/types";

/**
 * Tool categories are finer-grained than article categories (there are no
 * "infra" guides yet), so map each tool category onto the closest body of
 * writing rather than rendering an empty related-guides block.
 */
const ARTICLE_CATEGORY_FOR: Record<ToolCategoryId, ArticleMeta["category"]> = {
  cost: "rag",
  llm: "llm",
  rag: "rag",
  infra: "llm",
  ml: "ml",
};

export function ToolPageAside({ tool }: { tool: ToolMeta }) {
  return (
    <aside className="space-y-8">
      <RelatedLinks
        title="Related tools"
        links={getRelatedTools(tool.slug).map((t) => ({ href: `/tools/${t.slug}`, label: t.name }))}
      />
      <RelatedLinks
        title="Related guides"
        links={getArticlesByCategory(ARTICLE_CATEGORY_FOR[tool.category], undefined, 2).map((a) => ({
          href: `/learn/${a.slug}`,
          label: a.title,
        }))}
      />
      <RelatedLinks
        title="Plan your budget"
        links={[
          { href: "/planner", label: "AI Budget Planner" },
          { href: "/pricing", label: "All model prices" },
        ]}
      />
    </aside>
  );
}

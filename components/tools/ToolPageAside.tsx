import { RelatedLinks } from "@/components/tools/RelatedLinks";
import { getRelatedTools } from "@/lib/tools";
import { getArticlesByCategory } from "@/content/learn";
import type { ToolMeta } from "@/lib/types";

export function ToolPageAside({ tool }: { tool: ToolMeta }) {
  return (
    <aside className="space-y-8">
      <RelatedLinks
        title="Related tools"
        links={getRelatedTools(tool.slug).map((t) => ({ href: `/tools/${t.slug}`, label: t.name }))}
      />
      <RelatedLinks
        title="Related guides"
        links={getArticlesByCategory(tool.category, undefined, 2).map((a) => ({
          href: `/learn/${a.slug}`,
          label: a.title,
        }))}
      />
      <RelatedLinks title="Plan your budget" links={[{ href: "/planner", label: "AI Budget Planner" }]} />
    </aside>
  );
}

import type { ToolMeta } from "@/lib/types";
import { ToolCard } from "./ToolCard";

interface ToolCategorySectionProps {
  title: string;
  description?: string;
  tools: ToolMeta[];
}

export function ToolCategorySection({ title, description, tools }: ToolCategorySectionProps) {
  return (
    <section>
      <div className="mb-5">
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <ToolCard key={tool.slug} tool={tool} />
        ))}
      </div>
    </section>
  );
}

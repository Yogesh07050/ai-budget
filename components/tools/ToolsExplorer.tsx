"use client";

import { useMemo, useState } from "react";
import { ToolCategorySection } from "@/components/tools/ToolCategorySection";
import { ToolCard } from "@/components/tools/ToolCard";
import type { ToolCategory, ToolMeta } from "@/lib/types";

interface ToolsExplorerProps {
  categories: ToolCategory[];
  tools: ToolMeta[];
}

export function ToolsExplorer({ categories, tools }: ToolsExplorerProps) {
  const [query, setQuery] = useState("");

  const normalized = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!normalized) return null;
    return tools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(normalized) ||
        tool.description.toLowerCase().includes(normalized)
    );
  }, [tools, normalized]);

  return (
    <div className="mt-8">
      <div className="relative max-w-md">
        <svg
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5" />
          <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tools — e.g. &quot;chunk&quot;, &quot;cost&quot;, &quot;F1&quot;"
          aria-label="Search tools"
          className="w-full rounded-md border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground outline-none transition-colors focus:border-accent"
        />
      </div>

      <div className="mt-10">
        {filtered ? (
          filtered.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((tool) => (
                <ToolCard key={tool.slug} tool={tool} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No tools match &quot;{query}&quot;. Try a different search, or{" "}
              <button
                type="button"
                onClick={() => setQuery("")}
                className="font-medium text-foreground underline underline-offset-2"
              >
                browse all tools
              </button>
              .
            </p>
          )
        ) : (
          <div className="space-y-14">
            {categories.map((category) => (
              <ToolCategorySection
                key={category.id}
                title={category.name}
                description={category.description}
                tools={tools.filter((tool) => tool.category === category.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

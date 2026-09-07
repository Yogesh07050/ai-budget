"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";

export interface SearchEntry {
  title: string;
  description: string;
  href: string;
  kind: string;
}

/**
 * Client-side filtering over a server-rendered list.
 *
 * Every entry is in the initial HTML, so crawlers see the full index and the
 * page is useful with JavaScript disabled; the input just narrows what is
 * already there. The command palette (⌘K) is faster for people who know what
 * they want — this page exists for the ones who don't, and for search engines.
 */
export function SiteSearch({ entries }: { entries: SearchEntry[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");

  const kinds = useMemo(() => ["all", ...new Set(entries.map((e) => e.kind))], [entries]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (kind !== "all" && e.kind !== kind) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.kind.toLowerCase().includes(q)
      );
    });
  }, [entries, query, kind]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[220px] flex-1">
          <span className="mb-1.5 block text-sm font-medium text-foreground">Search</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tokens, GPU, caching, Claude…"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent"
          />
        </label>
        <label>
          <span className="mb-1.5 block text-sm font-medium text-foreground">Type</span>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
          >
            {kinds.map((k) => (
              <option key={k} value={k}>
                {k === "all" ? "Everything" : k}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="text-sm text-muted-foreground">
        {results.length} of {entries.length} pages
      </p>

      <ul className="space-y-3">
        {results.map((entry) => (
          <li key={entry.href}>
            <Link
              href={entry.href}
              className="group block rounded-lg border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground group-hover:text-accent">
                  {entry.title}
                </span>
                <Badge>{entry.kind}</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{entry.description}</p>
            </Link>
          </li>
        ))}
        {results.length === 0 && (
          <li className="rounded-lg border border-border bg-muted p-6 text-center text-sm text-muted-foreground">
            Nothing matches “{query}”. Try a broader term, or browse the{" "}
            <Link href="/tools" className="underline">
              full tool list
            </Link>
            .
          </li>
        )}
      </ul>
    </div>
  );
}

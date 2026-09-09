"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TOOLS } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";
import { MODEL_PRICING, modelSlug } from "@/lib/pricing/models";
import { MODEL_TASKS } from "@/content/tasks";
import { trackPaletteOpened } from "@/lib/analytics";

interface Command {
  id: string;
  label: string;
  hint: string;
  href: string;
}

/**
 * ⌘K / Ctrl-K jump-to-anything.
 *
 * With 20+ tools, 10 guides, and a model page per entry in the pricing
 * database, navigation by menu stops scaling — and a command palette is the
 * interaction developers reach for first.
 */
const RECENTS_KEY = "aibudget-recent-commands";
const MAX_RECENTS = 5;

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<Command[]>(
    () => [
      { id: "planner", label: "AI Budget Planner", hint: "Page", href: "/planner" },
      { id: "pricing", label: "Model pricing database", hint: "Page", href: "/pricing" },
      { id: "models", label: "Models by tier", hint: "Page", href: "/models" },
      { id: "providers", label: "Pricing by provider", hint: "Page", href: "/providers" },
      { id: "methodology", label: "Methodology", hint: "Page", href: "/methodology" },
      { id: "templates", label: "Cost templates", hint: "Page", href: "/templates" },
      { id: "glossary", label: "Glossary", hint: "Page", href: "/glossary" },
      { id: "changelog", label: "Price changelog", hint: "Page", href: "/changelog" },
      { id: "search", label: "Search everything", hint: "Page", href: "/search" },
      { id: "widgets", label: "Embeddable widgets", hint: "Page", href: "/widgets" },
      ...TOOLS.map((t) => ({
        id: `tool-${t.slug}`,
        label: t.name,
        hint: "Tool",
        href: `/tools/${t.slug}`,
      })),
      ...ARTICLES.map((a) => ({
        id: `article-${a.slug}`,
        label: a.title,
        hint: "Guide",
        href: `/learn/${a.slug}`,
      })),
      ...MODEL_TASKS.map((t) => ({
        id: `task-${t.slug}`,
        label: `Cheapest model for ${t.name.toLowerCase()}`,
        hint: "Ranking",
        href: `/cheapest-model-for/${t.slug}`,
      })),
      ...MODEL_PRICING.map((m) => ({
        id: `model-${m.provider}-${m.model}`,
        label: `${m.displayName} (${m.providerName})`,
        hint: "Model",
        href: `/models/${modelSlug(m)}`,
      })),
    ],
    []
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // With no query, lead with what this visitor actually opened before —
      // far more useful than the same fixed five links every time.
      const recents = recentIds
        .map((id) => commands.find((c) => c.id === id))
        .filter((c): c is Command => Boolean(c));
      const rest = commands.filter((c) => !recentIds.includes(c.id));
      return [...recents, ...rest].slice(0, 8);
    }
    return commands
      .filter((c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q))
      .slice(0, 12);
  }, [query, commands, recentIds]);

  // Closing always resets the query and highlight, so the palette reopens
  // clean. Doing it here rather than in an effect keeps the reset in the one
  // place that actually causes it.
  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => {
          if (v) {
            setQuery("");
            setActiveIndex(0);
          } else {
            trackPaletteOpened();
          }
          return !v;
        });
      }
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Recents live only in this browser and hold command ids, never queries.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENTS_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
          setRecentIds(parsed.filter((v): v is string => typeof v === "string").slice(0, MAX_RECENTS));
        }
      }
    } catch {
      // Storage unavailable — the palette just won't show recents.
    }
  }, []);

  const remember = useCallback((id: string) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((v) => v !== id)].slice(0, MAX_RECENTS);
      try {
        localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
      } catch {
        // Non-fatal.
      }
      return next;
    });
  }, []);

  // Clamp during render rather than correcting in an effect: as the result
  // list shrinks while typing, the stored index can point past the end for a
  // frame, and an effect would fix that only after a wasted render.
  const safeIndex = Math.min(activeIndex, Math.max(results.length - 1, 0));

  const go = useCallback(
    (command: Command) => {
      remember(command.id);
      close();
      router.push(command.href);
    },
    [close, remember, router]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[15vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((safeIndex + 1) % Math.max(results.length, 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((safeIndex - 1 + results.length) % Math.max(results.length, 1));
            } else if (e.key === "Enter" && results[safeIndex]) {
              e.preventDefault();
              go(results[safeIndex]);
            }
          }}
          placeholder="Search tools, guides, models…"
          aria-label="Search"
          className="w-full border-b border-border bg-transparent px-4 py-3.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />

        <ul className="max-h-80 overflow-y-auto p-1.5">
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-muted-foreground">No matches.</li>
          )}
          {results.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => go(c)}
                onMouseEnter={() => setActiveIndex(i)}
                className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  i === safeIndex ? "bg-accent-soft text-accent" : "text-foreground hover:bg-muted"
                }`}
              >
                <span className="truncate">{c.label}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{c.hint}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          <kbd className="font-mono">↑↓</kbd> navigate · <kbd className="font-mono">↵</kbd> open ·{" "}
          <kbd className="font-mono">esc</kbd> close
        </div>
      </div>
    </div>
  );
}

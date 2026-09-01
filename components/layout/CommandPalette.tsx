"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TOOLS } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";
import { MODEL_PRICING, modelSlug } from "@/lib/pricing/models";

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
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<Command[]>(
    () => [
      { id: "planner", label: "AI Budget Planner", hint: "Page", href: "/planner" },
      { id: "pricing", label: "Model pricing database", hint: "Page", href: "/pricing" },
      { id: "templates", label: "Cost templates", hint: "Page", href: "/templates" },
      { id: "glossary", label: "Glossary", hint: "Page", href: "/glossary" },
      { id: "changelog", label: "Price changelog", hint: "Page", href: "/changelog" },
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
    if (!q) return commands.slice(0, 8);
    return commands
      .filter((c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q))
      .slice(0, 12);
  }, [query, commands]);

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

  // Clamp during render rather than correcting in an effect: as the result
  // list shrinks while typing, the stored index can point past the end for a
  // frame, and an effect would fix that only after a wasted render.
  const safeIndex = Math.min(activeIndex, Math.max(results.length - 1, 0));

  const go = useCallback(
    (href: string) => {
      close();
      router.push(href);
    },
    [close, router]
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
              go(results[safeIndex].href);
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
                onClick={() => go(c.href)}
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

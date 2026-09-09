"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * A labelled, collapsible section.
 *
 * Used for the planner's "refine" panels: detail that matters to some people
 * some of the time, and shouldn't stand between everyone else and their
 * number.
 *
 * Open state is controlled by the parent so that an "Edit" link elsewhere on
 * the page can open a specific panel and scroll to it.
 */
export function Disclosure({
  id,
  title,
  summary,
  open,
  onToggle,
  children,
  className,
}: {
  id: string;
  title: string;
  /** Shown collapsed — the current value, so the panel is useful shut. */
  summary?: ReactNode;
  open: boolean;
  onToggle: (open: boolean) => void;
  children: ReactNode;
  className?: string;
}) {
  const contentId = `${id}-content`;

  return (
    <div id={id} className={cn("scroll-mt-24 rounded-lg border border-border bg-card", className)}>
      <button
        type="button"
        onClick={() => onToggle(!open)}
        aria-expanded={open}
        aria-controls={contentId}
        className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-muted"
      >
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-foreground">{title}</span>
          {summary && !open && (
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">{summary}</span>
          )}
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn(
            "shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        >
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div id={contentId} className="border-t border-border p-5">
          {children}
        </div>
      )}
    </div>
  );
}

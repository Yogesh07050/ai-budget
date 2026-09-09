"use client";

import { usePathname } from "next/navigation";
import { LinkButton, Button } from "@/components/ui/Button";
import { useCompareTray } from "@/components/providers/CompareTrayProvider";
import { modelKey } from "@/lib/pricing/models";

/**
 * A docked bar listing the models the visitor has picked out.
 *
 * Only appears once something is in it, and hides itself on the comparison
 * page it links to — a tray pointing at the page you are already on is noise.
 */
export function CompareTray() {
  const { models, remove, clear } = useCompareTray();
  const pathname = usePathname();

  if (models.length === 0) return null;
  if (pathname === "/compare") return null;
  if (pathname?.startsWith("/embed")) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur print:hidden"
      role="region"
      aria-label="Model comparison tray"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <span className="text-sm font-medium text-foreground">
          Comparing {models.length}
        </span>

        <ul className="flex flex-1 flex-wrap gap-2">
          {models.map((m) => (
            <li key={modelKey(m)}>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs text-foreground">
                {m.displayName}
                <button
                  type="button"
                  onClick={() => remove(modelKey(m))}
                  aria-label={`Remove ${m.displayName} from comparison`}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="M5 5l14 14M19 5L5 19"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </span>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 gap-2">
          <Button type="button" variant="ghost" onClick={clear} className="px-3 py-1.5 text-sm">
            Clear
          </Button>
          <LinkButton
            href={`/compare?models=${models.map(modelKey).join(",")}`}
            className="px-3 py-1.5 text-sm"
          >
            Compare {models.length}
          </LinkButton>
        </div>
      </div>
    </div>
  );
}

/** A checkbox-style toggle that adds or removes one model from the tray. */
export function CompareToggle({ modelKey: key, label }: { modelKey: string; label: string }) {
  const { has, toggle, isFull } = useCompareTray();
  const active = has(key);

  return (
    <button
      type="button"
      onClick={() => toggle(key)}
      disabled={!active && isFull}
      aria-pressed={active}
      title={
        !active && isFull ? "The comparison tray is full — remove one first." : undefined
      }
      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-40 ${
        active
          ? "border-accent bg-accent-soft text-accent"
          : "border-border text-muted-foreground hover:border-accent/40 hover:text-foreground"
      }`}
    >
      {active ? "✓ Comparing" : "Compare"}
      <span className="sr-only"> {label}</span>
    </button>
  );
}

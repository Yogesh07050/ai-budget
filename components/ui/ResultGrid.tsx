import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

interface ResultItem {
  label: string;
  value: string;
  emphasis?: boolean;
}

interface ResultGridProps {
  items: ResultItem[];
  className?: string;
}

export function ResultGrid({ items, className }: ResultGridProps) {
  const hero = items.find((item) => item.emphasis);
  const rest = items.filter((item) => item !== hero);

  return (
    <div className={cn("space-y-3", className)} aria-live="polite">
      {hero && (
        <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-accent">
            {hero.label}
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">{hero.value}</div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {rest.map((item) => (
          <div key={item.label} className="rounded-md border border-border bg-muted p-4">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {item.label}
            </div>
            <div className="mt-1 text-xl font-semibold tabular-nums text-foreground">
              {item.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ResultCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-md border border-border bg-muted p-4", className)}>
      {children}
    </div>
  );
}

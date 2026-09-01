"use client";

import { cn } from "@/lib/utils/cn";

export interface RankBarItem {
  label: string;
  valueUsd: number;
  /** Renders in the accent color and bold — used to mark the selected row. */
  highlighted?: boolean;
  sublabel?: string;
}

/**
 * Magnitude comparison across many entities (models, vendors, GPUs).
 *
 * One measure, one series — so there is no legend and no categorical
 * palette: a single blue reads as "amount", and the ranking itself carries
 * the meaning. Every bar is directly labelled with its value, so the chart
 * never depends on comparing bar lengths by eye.
 */
export function RankBarChart({
  items,
  format,
  className,
  emptyMessage = "No data to compare.",
}: {
  items: RankBarItem[];
  format: (usd: number) => string;
  className?: string;
  emptyMessage?: string;
}) {
  const finite = items.filter((i) => Number.isFinite(i.valueUsd));
  if (finite.length === 0) {
    return <p className={cn("text-sm text-muted-foreground", className)}>{emptyMessage}</p>;
  }

  const max = Math.max(...finite.map((i) => i.valueUsd), 0);

  return (
    <ul className={cn("space-y-2.5", className)}>
      {finite.map((item) => {
        // Floor at 1.5% so a near-zero but non-zero cost still renders a
        // visible mark rather than disappearing into the axis.
        const width = max > 0 ? Math.max((item.valueUsd / max) * 100, 1.5) : 0;
        return (
          <li key={item.label} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3">
            <div className="min-w-0">
              <div
                className={cn(
                  "truncate text-sm",
                  item.highlighted ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
                title={item.label}
              >
                {item.label}
              </div>
              {item.sublabel && (
                <div className="truncate text-xs text-muted-foreground">{item.sublabel}</div>
              )}
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                style={{
                  width: `${width}%`,
                  background: item.highlighted ? "var(--color-accent)" : "var(--color-series-1)",
                }}
                className="h-full rounded-full transition-[width] duration-300"
              />
            </div>

            <div
              className={cn(
                "shrink-0 text-right text-sm tabular-nums",
                item.highlighted ? "font-semibold text-foreground" : "text-foreground"
              )}
            >
              {format(item.valueUsd)}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

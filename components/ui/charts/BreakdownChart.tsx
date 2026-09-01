"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";

export interface BreakdownItem {
  label: string;
  valueUsd: number;
}

/**
 * Categorical series slots, assigned in fixed order and never cycled. Past
 * six categories the caller must fold the tail into "Other" rather than
 * generating a seventh hue.
 */
const SERIES = [
  "var(--color-series-1)",
  "var(--color-series-2)",
  "var(--color-series-3)",
  "var(--color-series-4)",
  "var(--color-series-5)",
  "var(--color-series-6)",
];

export const MAX_BREAKDOWN_SERIES = SERIES.length;

interface BreakdownChartProps {
  items: BreakdownItem[];
  format: (usd: number) => string;
  title?: string;
  className?: string;
}

/**
 * Part-to-whole cost breakdown: one stacked bar plus a directly-labelled
 * legend carrying the value and share for every segment.
 *
 * Three of the six light-mode series colors sit below 3:1 against the light
 * surface, so identity is never carried by color alone — every segment is
 * named and valued in the list below the bar, and a table view is one click
 * away for assistive tech and print.
 */
export function BreakdownChart({ items, format, title, className }: BreakdownChartProps) {
  const [showTable, setShowTable] = useState(false);

  const positive = items.filter((item) => Number.isFinite(item.valueUsd) && item.valueUsd > 0);
  const total = positive.reduce((sum, item) => sum + item.valueUsd, 0);

  if (total <= 0) {
    return (
      <div className={cn("rounded-md border border-border bg-muted p-4 text-sm text-muted-foreground", className)}>
        No costs to break down yet — enter usage above.
      </div>
    );
  }

  const segments = positive.map((item, index) => ({
    ...item,
    color: SERIES[index % SERIES.length],
    share: (item.valueUsd / total) * 100,
  }));

  return (
    <figure className={cn("space-y-3", className)}>
      {title && (
        <figcaption className="flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground">{title}</span>
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
            aria-expanded={showTable}
          >
            {showTable ? "Show chart" : "Show table"}
          </button>
        </figcaption>
      )}

      {!showTable && (
        <>
          {/* 2px surface gaps between segments keep adjacent fills separable. */}
          <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-full" role="presentation">
            {segments.map((seg) => (
              <div
                key={seg.label}
                title={`${seg.label}: ${format(seg.valueUsd)} (${seg.share.toFixed(1)}%)`}
                style={{ width: `${seg.share}%`, background: seg.color }}
                className="h-full min-w-[2px] first:rounded-l-full last:rounded-r-full"
              />
            ))}
          </div>

          <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {segments.map((seg) => (
              <li key={seg.label} className="flex items-center gap-2.5 text-sm">
                <span
                  aria-hidden="true"
                  style={{ background: seg.color }}
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                />
                <span className="flex-1 truncate text-muted-foreground">{seg.label}</span>
                <span className="tabular-nums font-medium text-foreground">
                  {format(seg.valueUsd)}
                </span>
                <span className="w-12 shrink-0 text-right tabular-nums text-xs text-muted-foreground">
                  {seg.share.toFixed(1)}%
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {showTable && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="py-2 pr-4 font-medium">Component</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Cost</th>
                <th scope="col" className="py-2 text-right font-medium">Share</th>
              </tr>
            </thead>
            <tbody>
              {segments.map((seg) => (
                <tr key={seg.label} className="border-b border-border/60">
                  <th scope="row" className="py-2 pr-4 text-left font-normal text-muted-foreground">
                    {seg.label}
                  </th>
                  <td className="py-2 pr-4 text-right tabular-nums text-foreground">
                    {format(seg.valueUsd)}
                  </td>
                  <td className="py-2 text-right tabular-nums text-muted-foreground">
                    {seg.share.toFixed(1)}%
                  </td>
                </tr>
              ))}
              <tr>
                <th scope="row" className="py-2 pr-4 text-left font-semibold text-foreground">Total</th>
                <td className="py-2 pr-4 text-right font-semibold tabular-nums text-foreground">
                  {format(total)}
                </td>
                <td className="py-2 text-right tabular-nums text-muted-foreground">100%</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}

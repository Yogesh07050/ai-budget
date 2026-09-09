import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface DataColumn<T> {
  key: string;
  label: string;
  align?: "left" | "right";
  /**
   * The identifying column. On narrow screens it becomes the card's heading;
   * every other column renders as a labelled row beneath it. Exactly one
   * column should be primary.
   */
  primary?: boolean;
  /** Hidden on narrow screens — for detail that isn't worth the vertical space. */
  hideOnMobile?: boolean;
  render: (row: T) => ReactNode;
}

/**
 * A table on desktop, a stack of cards on mobile.
 *
 * Horizontally scrolling tables technically "work" on a phone but are
 * miserable to read — you lose the header the moment you scroll to the value
 * you care about. Below `sm` each row becomes a card whose fields carry their
 * own labels, so nothing depends on remembering a column position.
 */
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = "Nothing to show.",
  className,
  caption,
}: {
  columns: DataColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
  className?: string;
  caption?: string;
}) {
  if (rows.length === 0) {
    return (
      <div className={cn("rounded-lg border border-border bg-muted p-6 text-center text-sm text-muted-foreground", className)}>
        {emptyMessage}
      </div>
    );
  }

  const primary = columns.find((c) => c.primary) ?? columns[0];
  const secondary = columns.filter((c) => c !== primary);

  return (
    <div className={className}>
      {/* Desktop: a real table, with all the semantics that brings. */}
      <div className="hidden overflow-x-auto rounded-lg border border-border sm:block">
        <table className="w-full text-sm">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="bg-muted">
            <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn("px-4 py-3 font-medium", col.align === "right" && "text-right")}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="border-t border-border">
                {columns.map((col) =>
                  col === primary ? (
                    <th key={col.key} scope="row" className="px-4 py-3 text-left font-normal">
                      {col.render(row)}
                    </th>
                  ) : (
                    <td
                      key={col.key}
                      className={cn(
                        "px-4 py-3 text-foreground",
                        col.align === "right" && "text-right tabular-nums"
                      )}
                    >
                      {col.render(row)}
                    </td>
                  )
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: one card per row, every value carrying its own label. */}
      <ul className="space-y-3 sm:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="rounded-lg border border-border bg-card p-4">
            <div className="font-medium text-foreground">{primary.render(row)}</div>
            <dl className="mt-3 space-y-1.5">
              {secondary
                .filter((col) => !col.hideOnMobile)
                .map((col) => (
                  <div key={col.key} className="flex items-baseline justify-between gap-3 text-sm">
                    <dt className="text-muted-foreground">{col.label}</dt>
                    <dd className="text-right tabular-nums text-foreground">{col.render(row)}</dd>
                  </div>
                ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}

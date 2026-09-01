"use client";

import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils/cn";

export interface LineSeries {
  name: string;
  /** Parallel to `xLabels`; values are USD (or any single unit). */
  values: number[];
}

const SERIES_COLORS = [
  "var(--color-series-1)",
  "var(--color-series-2)",
  "var(--color-series-3)",
];

const VIEW_W = 640;
const VIEW_H = 260;
const PAD = { top: 16, right: 16, bottom: 34, left: 60 };

/**
 * Change-over-a-driver line chart — cost as usage scales, or two cost models
 * crossing at a break-even point.
 *
 * One y-axis only, always. Two measures of different scale get two charts,
 * never a second axis. A crosshair and tooltip follow the pointer; every
 * series is named in the legend, and the underlying numbers are available as
 * a table so the chart is never the only way to read the data.
 */
export function LineChart({
  series,
  xLabels,
  format,
  xAxisLabel,
  className,
}: {
  series: LineSeries[];
  xLabels: string[];
  format: (value: number) => string;
  xAxisLabel?: string;
  className?: string;
}) {
  const gradientId = useId();
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);

  const { max, points, ticks } = useMemo(() => {
    const all = series.flatMap((s) => s.values).filter(Number.isFinite);
    const rawMax = all.length ? Math.max(...all) : 0;
    // Round the axis up to a clean power-of-ten multiple so gridlines land on
    // readable numbers instead of the data's exact maximum.
    const magnitude = rawMax > 0 ? Math.pow(10, Math.floor(Math.log10(rawMax))) : 1;
    const niceMax = rawMax > 0 ? Math.ceil(rawMax / magnitude) * magnitude : 1;

    const plotW = VIEW_W - PAD.left - PAD.right;
    const plotH = VIEW_H - PAD.top - PAD.bottom;
    const stepX = xLabels.length > 1 ? plotW / (xLabels.length - 1) : 0;

    const pts = series.map((s) =>
      s.values.map((v, i) => ({
        x: PAD.left + i * stepX,
        y: PAD.top + plotH - (Number.isFinite(v) ? v / niceMax : 0) * plotH,
      }))
    );

    return {
      max: niceMax,
      points: pts,
      ticks: [0, 0.25, 0.5, 0.75, 1].map((f) => ({
        value: niceMax * f,
        y: PAD.top + plotH - f * plotH,
      })),
    };
  }, [series, xLabels.length]);

  if (series.length === 0 || xLabels.length === 0) return null;

  const plotW = VIEW_W - PAD.left - PAD.right;
  const stepX = xLabels.length > 1 ? plotW / (xLabels.length - 1) : 0;

  // Label every nth tick so the axis never collides at narrow widths.
  const labelEvery = Math.max(1, Math.ceil(xLabels.length / 6));

  return (
    <figure className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {series.length > 1 && (
          <ul className="flex flex-wrap items-center gap-4">
            {series.map((s, i) => (
              <li key={s.name} className="flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  aria-hidden="true"
                  style={{ background: SERIES_COLORS[i % SERIES_COLORS.length] }}
                  className="h-2.5 w-2.5 rounded-sm"
                />
                {s.name}
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          className="ml-auto text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
          aria-expanded={showTable}
        >
          {showTable ? "Show chart" : "Show table"}
        </button>
      </div>

      {!showTable && (
        <div className="relative">
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="w-full"
            role="img"
            aria-label={`Line chart: ${series.map((s) => s.name).join(", ")}`}
            onMouseLeave={() => setHoverIndex(null)}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-series-1)" stopOpacity="0.18" />
                <stop offset="100%" stopColor="var(--color-series-1)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Recessive gridlines and axis labels. */}
            {ticks.map((t) => (
              <g key={t.y}>
                <line
                  x1={PAD.left}
                  x2={VIEW_W - PAD.right}
                  y1={t.y}
                  y2={t.y}
                  stroke="var(--color-chart-grid)"
                  strokeWidth="1"
                />
                <text
                  x={PAD.left - 8}
                  y={t.y + 4}
                  textAnchor="end"
                  className="fill-[var(--color-muted-foreground)] text-[11px] tabular-nums"
                >
                  {format(t.value)}
                </text>
              </g>
            ))}

            {xLabels.map((label, i) =>
              i % labelEvery === 0 || i === xLabels.length - 1 ? (
                <text
                  key={label + i}
                  x={PAD.left + i * stepX}
                  y={VIEW_H - PAD.bottom + 18}
                  textAnchor={i === 0 ? "start" : i === xLabels.length - 1 ? "end" : "middle"}
                  className="fill-[var(--color-muted-foreground)] text-[11px] tabular-nums"
                >
                  {label}
                </text>
              ) : null
            )}

            {/* Area under the first series only — a second fill would muddy the crossing. */}
            {points[0] && points[0].length > 1 && (
              <path
                d={`M ${points[0][0].x} ${VIEW_H - PAD.bottom} ${points[0]
                  .map((p) => `L ${p.x} ${p.y}`)
                  .join(" ")} L ${points[0][points[0].length - 1].x} ${VIEW_H - PAD.bottom} Z`}
                fill={`url(#${gradientId})`}
              />
            )}

            {points.map((pts, i) => (
              <polyline
                key={series[i].name}
                points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke={SERIES_COLORS[i % SERIES_COLORS.length]}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

            {hoverIndex !== null && (
              <line
                x1={PAD.left + hoverIndex * stepX}
                x2={PAD.left + hoverIndex * stepX}
                y1={PAD.top}
                y2={VIEW_H - PAD.bottom}
                stroke="var(--color-muted-foreground)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}

            {hoverIndex !== null &&
              points.map((pts, i) =>
                pts[hoverIndex] ? (
                  <circle
                    key={series[i].name}
                    cx={pts[hoverIndex].x}
                    cy={pts[hoverIndex].y}
                    r="4.5"
                    fill={SERIES_COLORS[i % SERIES_COLORS.length]}
                    stroke="var(--color-card)"
                    strokeWidth="2"
                  />
                ) : null
              )}

            {/* Invisible hit targets, wider than the marks themselves. */}
            {xLabels.map((label, i) => (
              <rect
                key={`hit-${i}`}
                x={PAD.left + i * stepX - stepX / 2}
                y={PAD.top}
                width={Math.max(stepX, 8)}
                height={VIEW_H - PAD.top - PAD.bottom}
                fill="transparent"
                onMouseEnter={() => setHoverIndex(i)}
              />
            ))}
          </svg>

          {hoverIndex !== null && (
            <div
              className="pointer-events-none absolute top-2 rounded-md border border-border bg-card px-3 py-2 text-xs shadow-md"
              style={{
                left: `${((PAD.left + hoverIndex * stepX) / VIEW_W) * 100}%`,
                transform:
                  hoverIndex > xLabels.length / 2 ? "translateX(-105%)" : "translateX(8px)",
              }}
            >
              <div className="font-medium text-foreground">
                {xAxisLabel ? `${xAxisLabel}: ` : ""}
                {xLabels[hoverIndex]}
              </div>
              {series.map((s, i) => (
                <div key={s.name} className="mt-1 flex items-center gap-2 text-muted-foreground">
                  <span
                    aria-hidden="true"
                    style={{ background: SERIES_COLORS[i % SERIES_COLORS.length] }}
                    className="h-2 w-2 rounded-sm"
                  />
                  <span>{s.name}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums text-foreground">
                    {format(s.values[hoverIndex])}
                  </span>
                </div>
              ))}
            </div>
          )}
          <span className="sr-only">Maximum value on this chart: {format(max)}</span>
        </div>
      )}

      {showTable && (
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="py-2 pr-4 font-medium">{xAxisLabel ?? "Step"}</th>
                {series.map((s) => (
                  <th key={s.name} scope="col" className="py-2 pr-4 text-right font-medium">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {xLabels.map((label, i) => (
                <tr key={label + i} className="border-b border-border/60">
                  <th scope="row" className="py-1.5 pr-4 text-left font-normal text-muted-foreground">
                    {label}
                  </th>
                  {series.map((s) => (
                    <td key={s.name} className="py-1.5 pr-4 text-right tabular-nums text-foreground">
                      {format(s.values[i])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}

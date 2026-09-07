"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { InfoBox } from "@/components/ui/InfoBox";
import { Badge } from "@/components/ui/Badge";
import { BreakdownChart, MAX_BREAKDOWN_SERIES } from "@/components/ui/charts/BreakdownChart";
import { LineChart } from "@/components/ui/charts/LineChart";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { parseUsageCsv, analyseUsage } from "@/lib/calculations/invoice";
import { formatCompactNumber, formatNumber, formatPercentage } from "@/lib/utils/format";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const SAMPLE = `date,model,n_context_tokens_total,n_generated_tokens_total,n_requests
2026-08-01,gpt-4o,4820000,612000,3100
2026-08-01,gpt-4o-mini,9100000,1400000,14200
2026-08-02,gpt-4o,5010000,640000,3250
2026-08-02,gpt-4o-mini,9400000,1460000,14800
2026-08-03,gpt-4o,5240000,668000,3390
2026-08-03,gpt-4o-mini,9900000,1510000,15400
2026-08-04,gpt-4o,4990000,631000,3210
2026-08-04,gpt-4o-mini,9250000,1441000,14550
2026-08-05,gpt-4o,5610000,712000,3620
2026-08-05,gpt-4o-mini,10400000,1602000,16300`;

/**
 * Reads a provider usage export and says where the money went.
 *
 * Every other tool estimates a cost that hasn't happened yet; this reads what
 * already did. Parsing runs entirely in the browser — a billing export is
 * sensitive, and it never leaves the page.
 */
export function InvoiceAnalyzer() {
  const { format } = useCurrency();
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState("");

  useEffect(() => {
    trackToolView("invoice-analyzer");
  }, []);

  const parsed = useMemo(() => (submitted ? parseUsageCsv(submitted) : null), [submitted]);
  const analysis = useMemo(
    () => (parsed && parsed.rows.length > 0 ? analyseUsage(parsed.rows) : null),
    [parsed]
  );

  useEffect(() => {
    if (analysis) trackToolCalculation("invoice-analyzer");
  }, [analysis]);

  // Past the palette's six slots, fold the tail into "Other" rather than
  // inventing a seventh hue.
  const breakdownItems = useMemo(() => {
    if (!analysis) return [];
    const rows = analysis.byModel.filter((m) => m.costUsd > 0);
    if (rows.length <= MAX_BREAKDOWN_SERIES) {
      return rows.map((m) => ({
        label: m.pricing?.displayName ?? m.model,
        valueUsd: m.costUsd,
      }));
    }
    const head = rows.slice(0, MAX_BREAKDOWN_SERIES - 1);
    const tail = rows.slice(MAX_BREAKDOWN_SERIES - 1);
    return [
      ...head.map((m) => ({ label: m.pricing?.displayName ?? m.model, valueUsd: m.costUsd })),
      {
        label: `Other (${tail.length} models)`,
        valueUsd: tail.reduce((sum, m) => sum + m.costUsd, 0),
      },
    ];
  }, [analysis]);

  const exportRows = useMemo(() => {
    if (!analysis) return [];
    return analysis.byModel.map((m) => ({
      Model: m.pricing?.displayName ?? m.model,
      "Input tokens": formatNumber(m.inputTokens),
      "Output tokens": formatNumber(m.outputTokens),
      Requests: formatNumber(m.requests),
      Cost: format(m.costUsd),
      Share: `${m.sharePercentage.toFixed(1)}%`,
    }));
  }, [analysis, format]);

  return (
    <Card>
      <div className="space-y-5">
        <div>
          <label htmlFor="invoice-csv" className="mb-1.5 block text-sm font-medium text-foreground">
            Paste your usage export (CSV)
          </label>
          <textarea
            id="invoice-csv"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            spellCheck={false}
            placeholder="date,model,n_context_tokens_total,n_generated_tokens_total,n_requests&#10;2026-08-01,gpt-4o,4820000,612000,3100"
            className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-xs text-foreground outline-none transition-colors focus:border-accent"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Nothing is uploaded — parsing runs in your browser. Column names are matched
            loosely, so OpenAI, Anthropic, and Google exports all work without reshaping.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={() => setSubmitted(text)} disabled={!text.trim()}>
            Analyse usage
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setText(SAMPLE);
              setSubmitted(SAMPLE);
            }}
          >
            Try a sample
          </Button>
          {submitted && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setText("");
                setSubmitted("");
              }}
            >
              Clear
            </Button>
          )}
        </div>

        {parsed?.errors.map((error) => (
          <InfoBox key={error} tone="error">
            {error}
          </InfoBox>
        ))}
        {parsed?.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        {analysis && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-accent/30 bg-accent-soft p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-accent">
                  Spend in this export
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                  {format(analysis.totalCostUsd)}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  over {analysis.daysCovered} day{analysis.daysCovered === 1 ? "" : "s"}
                </div>
              </div>
              <Stat
                label="Projected monthly"
                value={format(analysis.projectedMonthlyUsd)}
                hint="at this daily rate"
              />
              <Stat
                label="Cost / request"
                value={format(analysis.costPerRequestUsd)}
                hint={`${formatCompactNumber(analysis.totalRequests)} requests`}
              />
              <Stat
                label="Input : output"
                value={
                  Number.isFinite(analysis.inputOutputRatio)
                    ? `${analysis.inputOutputRatio.toFixed(1)} : 1`
                    : "—"
                }
                hint={
                  analysis.inputOutputRatio > 3 ? "caching will pay off" : "generation-heavy"
                }
              />
            </div>

            <BreakdownChart
              title="Where the money went"
              items={breakdownItems}
              format={(usd) => format(usd)}
            />

            {analysis.daily.length > 1 && (
              <div>
                <h3 className="mb-2 text-sm font-semibold text-foreground">Daily spend</h3>
                <LineChart
                  series={[
                    { name: "Daily cost", values: analysis.daily.map((d) => d.costUsd) },
                  ]}
                  xLabels={analysis.daily.map((d) => d.date.slice(5))}
                  format={(v) => format(v)}
                  xAxisLabel="Date"
                />
              </div>
            )}

            <div>
              <h3 className="mb-3 text-sm font-semibold text-foreground">By model</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th scope="col" className="py-2 pr-4 font-medium">Model</th>
                      <th scope="col" className="py-2 pr-4 text-right font-medium">Input</th>
                      <th scope="col" className="py-2 pr-4 text-right font-medium">Output</th>
                      <th scope="col" className="py-2 pr-4 text-right font-medium">Requests</th>
                      <th scope="col" className="py-2 pr-4 text-right font-medium">Cost</th>
                      <th scope="col" className="py-2 text-right font-medium">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.byModel.map((m) => (
                      <tr key={m.model} className="border-b border-border/60">
                        <th scope="row" className="py-2 pr-4 text-left font-normal">
                          <span className="text-foreground">
                            {m.pricing?.displayName ?? m.model}
                          </span>
                          {!m.pricing && (
                            <Badge className="ml-2 border-warning-border bg-warning text-warning-foreground">
                              no price on file
                            </Badge>
                          )}
                        </th>
                        <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                          {formatCompactNumber(m.inputTokens)}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                          {formatCompactNumber(m.outputTokens)}
                        </td>
                        <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                          {formatCompactNumber(m.requests)}
                        </td>
                        <td className="py-2 pr-4 text-right font-medium tabular-nums text-foreground">
                          {format(m.costUsd)}
                        </td>
                        <td className="py-2 text-right tabular-nums text-muted-foreground">
                          {formatPercentage(m.sharePercentage)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {analysis.opportunities.length > 0 && (
              <div>
                <h3 className="mb-3 text-sm font-semibold text-foreground">
                  What would actually cut this bill
                </h3>
                <ul className="space-y-3">
                  {analysis.opportunities.map((op) => (
                    <li
                      key={op.id}
                      className="rounded-lg border border-success-border bg-success p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-success-foreground">
                          {op.title}
                        </span>
                        <span className="text-sm font-bold tabular-nums text-success-foreground">
                          −{format(op.monthlySavingUsd)} / mo
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-success-foreground opacity-90">
                        {op.rationale}
                      </p>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted-foreground">
                  Savings assume the stated hit rates and traffic shares. They stack imperfectly —
                  treat the total as an upper bound, not a promise.
                </p>
              </div>
            )}

            {analysis.warnings.map((warning) => (
              <InfoBox key={warning} tone="warning">
                {warning}
              </InfoBox>
            ))}

            <ExportButtons
              tool="invoice-analyzer"
              filename="ai-spend-by-model"
              rows={exportRows}
              summary={`AI spend analysis — ${format(analysis.totalCostUsd)} over ${analysis.daysCovered} days, projected ${format(analysis.projectedMonthlyUsd)}/month`}
            />
          </>
        )}
      </div>
    </Card>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-md border border-border bg-muted p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

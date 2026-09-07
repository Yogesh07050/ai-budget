"use client";

import { useMemo } from "react";
import type { PlannerState, PlannerBudgetResult } from "@/lib/planner/types";
import { InfoBox, WarningBox } from "@/components/ui/InfoBox";
import { MODEL_PRICING, findModelPricing } from "@/lib/pricing/models";
import { formatNumber, formatUSD } from "@/lib/utils/format";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ExportButtons } from "@/components/ui/ExportButtons";

interface BudgetStepProps {
  state: PlannerState;
  result: PlannerBudgetResult;
  onEditStep: (stepId: string) => void;
}

const CATEGORY_COLORS = [
  "bg-accent",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-400",
  "bg-violet-400",
];

export function BudgetStep({ state, result, onEditStep }: BudgetStepProps) {
  const { format } = useCurrency();
  const breakdown = useMemo(() => {
    const items = [
      { label: "LLM", amountUsd: result.llmCostUsd },
      ...(state.ragEnabled ? [{ label: "Embeddings", amountUsd: result.embeddingCostUsd }] : []),
      ...result.infrastructureBreakdown
        .filter((item) => state.ragEnabled || (item.key !== "vectorDbMonthlyEstimate" && item.key !== "storageMonthlyEstimate" && item.key !== "cachingMonthlyEstimate"))
        .map((item) => ({ label: item.label, amountUsd: item.amountUsd })),
    ].filter((item) => item.amountUsd > 0);

    const total = items.reduce((sum, item) => sum + item.amountUsd, 0);
    return items
      .map((item) => ({ ...item, percentage: total > 0 ? (item.amountUsd / total) * 100 : 0 }))
      .sort((a, b) => b.amountUsd - a.amountUsd);
  }, [result, state.ragEnabled]);

  const pricing = findModelPricing(state.llmModel.provider, state.llmModel.model) ?? MODEL_PRICING[0];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Your AI Budget</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Estimated monthly cost based on the assumptions below.
        </p>
      </div>

      <div className="rounded-lg border border-accent/30 bg-accent-soft p-6">
        <div className="text-xs font-medium uppercase tracking-wide text-accent">
          Estimated monthly cost
        </div>
        <div className="mt-1 text-4xl font-bold tabular-nums text-foreground">
          {format(result.totalExpectedUsd, { maximumFractionDigits: 0 })}
        </div>
        <div className="mt-1 text-sm text-muted-foreground">
          Likely range: {format(result.totalLowUsd, { maximumFractionDigits: 0 })} –{" "}
          {format(result.totalHighUsd, { maximumFractionDigits: 0 })} / month
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-foreground">Cost breakdown</h3>
        <div className="mt-3 space-y-2" role="list" aria-label="Cost breakdown by category">
          {breakdown.map((item, index) => (
            <div key={item.label} role="listitem" className="flex items-center gap-3">
              <span className="w-24 shrink-0 text-xs text-muted-foreground">{item.label}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full ${CATEGORY_COLORS[index % CATEGORY_COLORS.length]}`}
                  style={{ width: `${Math.max(2, item.percentage)}%` }}
                />
              </div>
              <span className="w-28 shrink-0 text-right text-xs tabular-nums text-foreground">
                {format(item.amountUsd, { maximumFractionDigits: 0 })}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { label: "Cost / user", value: format(result.costPerUserUsd) },
          { label: "Cost / request", value: format(result.costPerRequestUsd) },
          { label: "Cost / 1K requests", value: format(result.costPer1KRequestsUsd) },
          { label: "Cost / 1M tokens", value: format(result.costPer1MTokensUsd) },
          { label: "Monthly requests", value: formatNumber(result.monthlyRequests) },
          { label: "Monthly tokens", value: formatNumber(result.monthlyInputTokens + result.monthlyOutputTokens) },
        ].map((stat) => (
          <div key={stat.label} className="rounded-md border border-border bg-muted p-3">
            <div className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
              {stat.label}
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-foreground">{stat.value}</div>
          </div>
        ))}
      </div>

      {result.warnings.map((w) => (
        <WarningBox key={w}>{w}</WarningBox>
      ))}

      <div>
        <h3 className="text-sm font-semibold text-foreground">Assumptions</h3>
        <dl className="mt-3 divide-y divide-border rounded-md border border-border text-sm">
          {[
            { label: "Monthly users", value: formatNumber(state.usage.monthlyUsers), step: "usage" },
            { label: "Requests / user / month", value: formatNumber(state.usage.requestsPerUserPerMonth), step: "usage" },
            { label: "Input / output tokens / request", value: `${formatNumber(state.usage.avgInputTokens)} / ${formatNumber(state.usage.avgOutputTokens)}`, step: "usage" },
            { label: "Model", value: `${pricing.providerName} ${pricing.displayName} (${formatUSD(pricing.inputPricePerMillionTokens)}/${formatUSD(pricing.outputPricePerMillionTokens)} per 1M)`, step: "model" },
            ...(state.ragEnabled
              ? [{ label: "RAG", value: `${formatNumber(state.rag.documents)} docs, ${formatNumber(state.rag.chunkSize)}-token chunks, ${state.rag.retrievedChunksPerQuery} retrieved/query`, step: "rag" }]
              : []),
            { label: "Infrastructure", value: format(result.infrastructureCostUsd), step: "infrastructure" },
            { label: "Pricing verified", value: pricing.lastUpdated, step: "model" },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4 p-3">
              <div>
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="font-medium text-foreground">{row.value}</dd>
              </div>
              <button
                type="button"
                onClick={() => onEditStep(row.step)}
                className="shrink-0 text-xs font-medium text-foreground underline underline-offset-2"
              >
                Edit
              </button>
            </div>
          ))}
        </dl>
      </div>

      <InfoBox tone="info">
        This is an estimate based on your assumptions, not a guarantee. Actual cost may vary —
        verify current provider pricing before deployment.
      </InfoBox>

      {/* A budget usually has to travel to someone who won't open the site —
          a PR, a doc, a finance review. Markdown is the format that gets there. */}
      <ExportButtons
        tool="planner"
        filename="ai-budget-estimate"
        summary={`Estimated monthly cost: ${format(result.totalExpectedUsd, { maximumFractionDigits: 0 })} (range ${format(result.totalLowUsd, { maximumFractionDigits: 0 })}–${format(result.totalHighUsd, { maximumFractionDigits: 0 })})`}
        rows={[
          { Component: "LLM", "Monthly cost": format(result.llmCostUsd) },
          { Component: "Embeddings", "Monthly cost": format(result.embeddingCostUsd) },
          { Component: "Infrastructure", "Monthly cost": format(result.infrastructureCostUsd) },
          { Component: "Total (expected)", "Monthly cost": format(result.totalExpectedUsd) },
          { Component: "Cost per user", "Monthly cost": format(result.costPerUserUsd) },
          { Component: "Cost per request", "Monthly cost": format(result.costPerRequestUsd) },
        ]}
      />
    </div>
  );
}

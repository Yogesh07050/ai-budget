"use client";

import { useMemo, useState } from "react";
import { SliderInput } from "@/components/ui/SliderInput";
import { RankBarChart } from "@/components/ui/charts/RankBarChart";
import { InfoBox } from "@/components/ui/InfoBox";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { calculateLlmCost } from "@/lib/calculations/llm-cost";
import { formatCompactNumber, formatNumber, formatPercentage } from "@/lib/utils/format";
import type { ModelPricing } from "@/lib/types";

/**
 * Head-to-head cost for a specific workload. Which model wins can flip with
 * the input/output ratio — a model with cheap input and expensive output
 * loses on generation-heavy work and wins on retrieval-heavy work — so the
 * comparison is only meaningful once the visitor sets their own mix.
 */
export function ComparisonCostPanel({ a, b }: { a: ModelPricing; b: ModelPricing }) {
  const { format } = useCurrency();
  const [inputTokens, setInputTokens] = useState(2000);
  const [outputTokens, setOutputTokens] = useState(500);
  const [requests, setRequests] = useState(200_000);

  const results = useMemo(() => {
    const compute = (model: ModelPricing) =>
      calculateLlmCost({ inputTokens, outputTokens, requests, pricing: model });
    return { a: compute(a), b: compute(b) };
  }, [a, b, inputTokens, outputTokens, requests]);

  const aTotal = results.a.totalCost;
  const bTotal = results.b.totalCost;
  const winner = aTotal <= bTotal ? a : b;
  const saving = Math.abs(aTotal - bTotal);
  const savingPct = Math.max(aTotal, bTotal) > 0 ? (saving / Math.max(aTotal, bTotal)) * 100 : 0;

  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <SliderInput
            id="cmp-input"
            label="Input tokens"
            value={inputTokens}
            onChange={setInputTokens}
            min={0}
            max={200_000}
            step={100}
            displayValue={formatNumber(inputTokens)}
          />
          <SliderInput
            id="cmp-output"
            label="Output tokens"
            value={outputTokens}
            onChange={setOutputTokens}
            min={0}
            max={20_000}
            step={50}
            displayValue={formatNumber(outputTokens)}
          />
          <SliderInput
            id="cmp-requests"
            label="Requests / month"
            value={requests}
            onChange={setRequests}
            min={1000}
            max={100_000_000}
            logarithmic
            displayValue={formatCompactNumber(requests)}
          />
        </div>

        <RankBarChart
          items={[
            {
              label: a.displayName,
              sublabel: a.providerName,
              valueUsd: aTotal,
              highlighted: winner === a,
            },
            {
              label: b.displayName,
              sublabel: b.providerName,
              valueUsd: bTotal,
              highlighted: winner === b,
            },
          ]}
          format={(usd) => format(usd)}
        />

        <InfoBox tone={saving > 0 ? "success" : "info"}>
          {saving > 0 ? (
            <>
              At this workload <strong>{winner.displayName}</strong> costs{" "}
              {format(saving)} less per month — {formatPercentage(savingPct)} cheaper.
            </>
          ) : (
            <>Both models cost the same at this workload.</>
          )}
        </InfoBox>

        <p className="text-xs text-muted-foreground">
          Try raising output tokens: models price generation differently from prefill, and the
          winner can change entirely when your workload shifts from reading to writing.
        </p>
      </div>
    </div>
  );
}

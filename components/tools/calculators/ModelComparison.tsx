"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { PlannerNumberField } from "@/components/planner/PlannerNumberField";
import { InfoBox } from "@/components/ui/InfoBox";
import { MODEL_PRICING, PRICING_DISCLAIMER } from "@/lib/pricing/models";
import { calculateLlmCost } from "@/lib/calculations/llm-cost";
import { formatUSD, formatNumber } from "@/lib/utils/format";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { trackToolView, trackToolCalculation } from "@/lib/analytics";

const DEFAULTS = { requests: 10000, avgInputTokens: 500, avgOutputTokens: 500 };

export function ModelComparison() {
  const { format } = useCurrency();
  const [requests, setRequests] = useState(DEFAULTS.requests);
  const [avgInputTokens, setAvgInputTokens] = useState(DEFAULTS.avgInputTokens);
  const [avgOutputTokens, setAvgOutputTokens] = useState(DEFAULTS.avgOutputTokens);

  useEffect(() => {
    trackToolView("model-comparison");
  }, []);

  const rows = useMemo(() => {
    const computed = MODEL_PRICING.map((pricing) => {
      const cost = calculateLlmCost({
        inputTokens: avgInputTokens,
        outputTokens: avgOutputTokens,
        requests,
        pricing,
      });
      return { pricing, monthlyCostUsd: cost.totalCost };
    });
    return computed.sort((a, b) => a.monthlyCostUsd - b.monthlyCostUsd);
  }, [requests, avgInputTokens, avgOutputTokens]);

  useEffect(() => {
    trackToolCalculation("model-comparison");
  }, [rows]);

  return (
    <div className="space-y-6">
      <Card>
        <h3 className="text-sm font-semibold text-foreground">Your workload assumptions</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Used to estimate a monthly cost for each model below — change these to match your own
          usage.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <PlannerNumberField
            id="cmp-requests"
            label="Monthly requests"
            value={requests}
            onChange={setRequests}
            min={1}
          />
          <PlannerNumberField
            id="cmp-input"
            label="Avg. input tokens / request"
            value={avgInputTokens}
            onChange={setAvgInputTokens}
            min={0}
            allowZero
          />
          <PlannerNumberField
            id="cmp-output"
            label="Avg. output tokens / request"
            value={avgOutputTokens}
            onChange={setAvgOutputTokens}
            min={0}
            allowZero
          />
        </div>
      </Card>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-medium">Model</th>
              <th scope="col" className="px-4 py-3 font-medium">Input</th>
              <th scope="col" className="px-4 py-3 font-medium">Output</th>
              <th scope="col" className="px-4 py-3 font-medium">Context window</th>
              <th scope="col" className="px-4 py-3 font-medium">Est. monthly cost</th>
              <th scope="col" className="px-4 py-3 font-medium">
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ pricing, monthlyCostUsd }, index) => (
              <tr key={`${pricing.provider}:${pricing.model}`} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  <div className="font-medium text-foreground">{pricing.displayName}</div>
                  <div className="text-xs text-muted-foreground">{pricing.providerName}</div>
                </td>
                <td className="px-4 py-3 tabular-nums text-foreground">
                  {formatUSD(pricing.inputPricePerMillionTokens)}/1M
                </td>
                <td className="px-4 py-3 tabular-nums text-foreground">
                  {formatUSD(pricing.outputPricePerMillionTokens)}/1M
                </td>
                <td className="px-4 py-3 tabular-nums text-foreground">
                  {formatNumber(pricing.contextWindowTokens)}
                </td>
                <td className="px-4 py-3 tabular-nums font-medium text-foreground">
                  {format(monthlyCostUsd)}
                  {index === 0 && (
                    <span className="ml-2 rounded-full bg-success px-2 py-0.5 text-[0.65rem] font-medium text-success-foreground">
                      Cheapest
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <LinkButton
                    href={`/planner?model=${pricing.provider}:${pricing.model}`}
                    variant="secondary"
                    className="whitespace-nowrap px-3 py-1.5 text-xs"
                  >
                    Use this model
                  </LinkButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <InfoBox tone="warning">{PRICING_DISCLAIMER}</InfoBox>

      <p className="text-sm text-muted-foreground">
        Want the full picture, including embeddings and infrastructure? Use the{" "}
        <Link href="/planner" className="underline underline-offset-2">
          AI Budget Planner
        </Link>
        .
      </p>
    </div>
  );
}

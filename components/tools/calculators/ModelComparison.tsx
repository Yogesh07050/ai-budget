"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/Button";
import { PlannerNumberField } from "@/components/planner/PlannerNumberField";
import { InfoBox } from "@/components/ui/InfoBox";
import { DataTable } from "@/components/ui/DataTable";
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

      <DataTable
        rows={rows}
        rowKey={({ pricing }) => `${pricing.provider}:${pricing.model}`}
        caption="Model pricing and estimated monthly cost"
        columns={[
          {
            key: "model",
            label: "Model",
            primary: true,
            render: ({ pricing }) => (
              <>
                {pricing.displayName}
                <span className="block text-xs font-normal text-muted-foreground">
                  {pricing.providerName}
                  {!pricing.verified && " · unverified"}
                </span>
              </>
            ),
          },
          {
            key: "input",
            label: "Input",
            align: "right",
            render: ({ pricing }) => `${formatUSD(pricing.inputPricePerMillionTokens)}/1M`,
          },
          {
            key: "output",
            label: "Output",
            align: "right",
            render: ({ pricing }) => `${formatUSD(pricing.outputPricePerMillionTokens)}/1M`,
          },
          {
            key: "context",
            label: "Context window",
            align: "right",
            render: ({ pricing }) => formatNumber(pricing.contextWindowTokens),
          },
          {
            key: "monthly",
            label: "Est. monthly cost",
            align: "right",
            // Rows are sorted cheapest-first, so identity against the head of
            // the list marks the winner without needing a row index.
            render: (row) => (
              <span className="whitespace-nowrap">
                <span className="font-medium">{format(row.monthlyCostUsd)}</span>
                {row === rows[0] && (
                  <span className="ml-2 rounded-full bg-success px-2 py-0.5 text-[0.65rem] font-medium text-success-foreground">
                    Cheapest
                  </span>
                )}
              </span>
            ),
          },
          {
            key: "action",
            label: "Action",
            hideOnMobile: true,
            render: ({ pricing }) => (
              <LinkButton
                href={`/planner?model=${pricing.provider}:${pricing.model}`}
                variant="secondary"
                className="whitespace-nowrap px-3 py-1.5 text-xs"
              >
                Use this model
              </LinkButton>
            ),
          },
        ]}
      />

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

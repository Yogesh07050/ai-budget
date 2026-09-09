"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SliderInput } from "@/components/ui/SliderInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { Badge } from "@/components/ui/Badge";
import { RankBarChart } from "@/components/ui/charts/RankBarChart";
import { DataTable } from "@/components/ui/DataTable";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useCompareTray } from "@/components/providers/CompareTrayProvider";
import { calculateLlmCost } from "@/lib/calculations/llm-cost";
import { MODEL_PRICING, modelKey, modelSlug } from "@/lib/pricing/models";
import { formatCompactNumber, formatNumber, formatUSD } from "@/lib/utils/format";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";
import type { ModelPricing } from "@/lib/types";

/** Every source-verified model, shown when the tray is empty. */
const VERIFIED_MODELS = MODEL_PRICING.filter((m) => m.verified);

/**
 * Compares every model in the tray against one workload.
 *
 * The pairwise /compare/a-vs-b pages are good for a search result; this is
 * what you want once you have an actual shortlist.
 */
export function MultiCompare() {
  const { format } = useCurrency();
  const { models: trayModels, remove, clear } = useCompareTray();

  const [inputTokens, setInputTokens] = useState(2000);
  const [outputTokens, setOutputTokens] = useState(500);
  const [requests, setRequests] = useState(200_000);
  const [urlModels, setUrlModels] = useState<ModelPricing[] | null>(null);

  useEffect(() => {
    trackToolView("multi-compare");

    // A shared link carries its own model list, so the recipient sees the
    // sender's comparison rather than whatever is in their own tray.
    const param = new URLSearchParams(window.location.search).get("models");
    if (!param) return;

    const parsed = param
      .split(",")
      .map((k) => MODEL_PRICING.find((m) => modelKey(m) === k))
      .filter((m): m is ModelPricing => Boolean(m));

    if (parsed.length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL on mount
      setUrlModels(parsed);
    }
  }, []);

  // Falling back to every verified model means an empty tray still shows
  // something useful — this page absorbed the old standalone Model Comparison
  // tool, whose whole job was the all-models view.
  const usingFallback = !urlModels && trayModels.length === 0;
  const models = urlModels ?? (trayModels.length > 0 ? trayModels : VERIFIED_MODELS);

  const rows = useMemo(
    () =>
      models
        .map((model) => ({
          model,
          result: calculateLlmCost({ inputTokens, outputTokens, requests, pricing: model }),
        }))
        .sort((a, b) => a.result.totalCost - b.result.totalCost),
    [models, inputTokens, outputTokens, requests]
  );

  useEffect(() => {
    if (rows.length > 0) trackToolCalculation("multi-compare");
  }, [rows.length]);

  if (models.length === 0) {
    return (
      <InfoBox tone="info">
        No verified models are available to compare right now. Browse the{" "}
        <Link href="/pricing" className="underline">
          pricing database
        </Link>{" "}
        instead.
      </InfoBox>
    );
  }

  const cheapest = rows[0];
  const priciest = rows[rows.length - 1];
  const spread =
    cheapest && priciest && cheapest.result.totalCost > 0
      ? priciest.result.totalCost / cheapest.result.totalCost
      : 1;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <SliderInput
          id="mc-input"
          label="Input tokens"
          value={inputTokens}
          onChange={setInputTokens}
          min={0}
          max={200_000}
          step={100}
          displayValue={formatNumber(inputTokens)}
        />
        <SliderInput
          id="mc-output"
          label="Output tokens"
          value={outputTokens}
          onChange={setOutputTokens}
          min={0}
          max={20_000}
          step={50}
          displayValue={formatNumber(outputTokens)}
        />
        <SliderInput
          id="mc-requests"
          label="Requests / month"
          value={requests}
          onChange={setRequests}
          min={1000}
          max={100_000_000}
          logarithmic
          displayValue={formatCompactNumber(requests)}
        />
      </div>

      {cheapest && rows.length > 1 && (
        <InfoBox tone="success">
          <strong>{cheapest.model.displayName}</strong> is cheapest for this workload at{" "}
          {format(cheapest.result.totalCost)} a month — {spread.toFixed(1)}× less than{" "}
          {priciest.model.displayName}.
        </InfoBox>
      )}

      <RankBarChart
        items={rows.map((r) => ({
          label: r.model.displayName,
          sublabel: r.model.providerName,
          valueUsd: r.result.totalCost,
          highlighted: r.model === cheapest?.model,
        }))}
        format={(usd) => format(usd)}
      />

      <DataTable
        rows={rows}
        rowKey={(r) => modelKey(r.model)}
        caption="Model comparison for this workload"
        columns={[
          {
            key: "model",
            label: "Model",
            primary: true,
            render: (r) => (
              <>
                <Link
                  href={`/models/${modelSlug(r.model)}`}
                  className="font-medium text-foreground hover:text-accent hover:underline"
                >
                  {r.model.displayName}
                </Link>
                <span className="block text-xs font-normal text-muted-foreground">
                  {r.model.providerName}
                  {!r.model.verified && " · unverified"}
                </span>
              </>
            ),
          },
          {
            key: "monthly",
            label: "Monthly",
            align: "right",
            render: (r) => format(r.result.totalCost),
          },
          {
            key: "per-request",
            label: "Per request",
            align: "right",
            render: (r) => format(r.result.costPerRequest),
          },
          {
            key: "rates",
            label: "In / out per 1M",
            align: "right",
            hideOnMobile: true,
            render: (r) =>
              `${formatUSD(r.model.inputPricePerMillionTokens)} / ${formatUSD(r.model.outputPricePerMillionTokens)}`,
          },
          {
            key: "context",
            label: "Context",
            align: "right",
            hideOnMobile: true,
            render: (r) => formatCompactNumber(r.model.contextWindowTokens),
          },
          {
            key: "tier",
            label: "Tier",
            hideOnMobile: true,
            render: (r) => <Badge>{r.model.tier}</Badge>,
          },
        ]}
      />

      {usingFallback && (
        <InfoBox tone="info">
          Showing every model with a source-verified rate. Add models to the tray from the{" "}
          <Link href="/pricing" className="underline">
            pricing database
          </Link>{" "}
          or any model page to narrow this to your own shortlist.
        </InfoBox>
      )}

      {!urlModels && !usingFallback && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">In your tray:</span>
          {models.map((m) => (
            <button
              key={modelKey(m)}
              type="button"
              onClick={() => remove(modelKey(m))}
              className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-error-border hover:text-error-foreground"
            >
              {m.displayName} ✕
            </button>
          ))}
          <button
            type="button"
            onClick={clear}
            className="text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            Clear all
          </button>
        </div>
      )}

      <ExportButtons
        tool="multi-compare"
        filename="model-comparison"
        summary={`Model comparison at ${formatNumber(inputTokens)} in / ${formatNumber(outputTokens)} out × ${formatCompactNumber(requests)} requests per month`}
        rows={rows.map((r) => ({
          Model: r.model.displayName,
          Provider: r.model.providerName,
          Monthly: format(r.result.totalCost),
          "Per request": format(r.result.costPerRequest),
          "Input / 1M": formatUSD(r.model.inputPricePerMillionTokens),
          "Output / 1M": formatUSD(r.model.outputPricePerMillionTokens),
        }))}
      />
    </div>
  );
}

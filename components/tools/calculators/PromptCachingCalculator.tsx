"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SelectInput } from "@/components/ui/SelectInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { LineChart } from "@/components/ui/charts/LineChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { calculateCachingSavings, calculateBatchSavings } from "@/lib/calculations/caching";
import { MODEL_PRICING, findModelByKey, modelKey } from "@/lib/pricing/models";
import { formatCompactNumber, formatNumber, formatPercentage } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = {
  model: "anthropic:claude-sonnet-5",
  prefix: 8000,
  variable: 500,
  output: 400,
  requests: 200_000,
  hit: 80,
  batchable: 30,
};

export function PromptCachingCalculator() {
  const { format } = useCurrency();
  const [model, setModel] = useState(DEFAULTS.model);
  const [prefix, setPrefix] = useState(DEFAULTS.prefix);
  const [variable, setVariable] = useState(DEFAULTS.variable);
  const [output, setOutput] = useState(DEFAULTS.output);
  const [requests, setRequests] = useState(DEFAULTS.requests);
  const [hit, setHit] = useState(DEFAULTS.hit);
  const [batchable, setBatchable] = useState(DEFAULTS.batchable);

  useEffect(() => {
    trackToolView("prompt-caching-calculator");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setModel(d.model);
    setPrefix(d.prefix);
    setVariable(d.variable);
    setOutput(d.output);
    setRequests(d.requests);
    setHit(d.hit);
    setBatchable(d.batchable);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({ model, prefix, variable, output, requests, hit, batchable }),
    [model, prefix, variable, output, requests, hit, batchable]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const pricing = findModelByKey(model) ?? MODEL_PRICING[0];

  const caching = useMemo(
    () =>
      calculateCachingSavings({
        cacheablePrefixTokens: prefix,
        variableInputTokens: variable,
        outputTokens: output,
        requestsPerMonth: requests,
        cacheHitRate: hit / 100,
        pricing,
      }),
    [prefix, variable, output, requests, hit, pricing]
  );

  const batch = useMemo(
    () =>
      calculateBatchSavings({
        inputTokens: prefix + variable,
        outputTokens: output,
        requestsPerMonth: requests,
        batchableFraction: batchable / 100,
        pricing,
      }),
    [prefix, variable, output, requests, batchable, pricing]
  );

  useEffect(() => {
    trackToolCalculation("prompt-caching-calculator");
  }, [caching]);

  // Sweep the hit rate so the shape of the saving curve is visible, including
  // the region below break-even where caching actively costs money.
  const curve = useMemo(() => {
    const labels: string[] = [];
    const values: number[] = [];
    for (let rate = 0; rate <= 100; rate += 10) {
      labels.push(`${rate}%`);
      values.push(
        calculateCachingSavings({
          cacheablePrefixTokens: prefix,
          variableInputTokens: variable,
          outputTokens: output,
          requestsPerMonth: requests,
          cacheHitRate: rate / 100,
          pricing,
        }).cachedMonthlyUsd
      );
    }
    return { labels, values };
  }, [prefix, variable, output, requests, pricing]);

  return (
    <Card>
      <div className="space-y-6">
        <SelectInput
          id="cache-model"
          label="Model"
          value={model}
          onChange={setModel}
          options={MODEL_PRICING.map((m) => ({
            value: modelKey(m),
            label: `${m.providerName} — ${m.displayName}${
              m.cachedInputPricePerMillionTokens ? "" : " (no cache rate on file)"
            }`,
          }))}
        />

        <SliderInput
          id="cache-prefix"
          label="Cacheable prefix"
          value={prefix}
          onChange={setPrefix}
          min={0}
          max={200_000}
          step={100}
          displayValue={`${formatNumber(prefix)} tokens`}
          helpText="System prompt, tool definitions, few-shot examples, pinned documents — anything identical across requests."
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SliderInput
            id="cache-variable"
            label="Variable input"
            value={variable}
            onChange={setVariable}
            min={0}
            max={50_000}
            step={50}
            displayValue={`${formatNumber(variable)} tokens`}
          />
          <SliderInput
            id="cache-output"
            label="Output tokens"
            value={output}
            onChange={setOutput}
            min={0}
            max={20_000}
            step={50}
            displayValue={`${formatNumber(output)} tokens`}
          />
        </div>

        <SliderInput
          id="cache-requests"
          label="Requests per month"
          value={requests}
          onChange={setRequests}
          min={1000}
          max={100_000_000}
          logarithmic
          displayValue={formatCompactNumber(requests)}
        />

        <SliderInput
          id="cache-hit"
          label="Cache hit rate"
          value={hit}
          onChange={setHit}
          min={0}
          max={100}
          displayValue={`${hit}%`}
          helpText={`Break-even for this model is around ${(caching.breakEvenHitRate * 100).toFixed(0)}%.`}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Without caching" value={format(caching.baselineMonthlyUsd)} />
          <Stat label="With caching" value={format(caching.cachedMonthlyUsd)} />
          <Stat
            label="Monthly saving"
            value={`${format(caching.monthlySavingUsd)} (${formatPercentage(caching.savingPercentage)})`}
            emphasis
          />
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">
            Monthly bill across every hit rate
          </h3>
          <LineChart
            series={[{ name: "Monthly cost", values: curve.values }]}
            xLabels={curve.labels}
            format={(v) => format(v)}
            xAxisLabel="Hit rate"
          />
        </div>

        {caching.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <hr className="border-border" />

        <div>
          <h3 className="text-base font-semibold text-foreground">Batch API savings</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Async batch endpoints trade latency for roughly {formatPercentage(batch.discount * 100, 0)} off.
            The saving is capped by how much of your traffic can genuinely wait.
          </p>
        </div>

        <SliderInput
          id="cache-batchable"
          label="Traffic that can tolerate async processing"
          value={batchable}
          onChange={setBatchable}
          min={0}
          max={100}
          displayValue={`${batchable}%`}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="All real-time" value={format(batch.realtimeMonthlyUsd)} />
          <Stat label="With batching" value={format(batch.mixedMonthlyUsd)} />
          <Stat
            label="Batch saving"
            value={`${format(batch.monthlySavingUsd)} (${formatPercentage(batch.savingPercentage)})`}
            emphasis
          />
        </div>

        <InfoBox tone="success">
          Combined, caching and batching could take this workload from{" "}
          {format(caching.baselineMonthlyUsd)} to roughly{" "}
          {format(Math.min(caching.cachedMonthlyUsd, batch.mixedMonthlyUsd))} per month. The two
          stack in practice, though not perfectly — batch requests may miss a warm cache.
        </InfoBox>

        {batch.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="prompt-caching-calculator" />
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div
      className={
        emphasis
          ? "rounded-md border border-accent/30 bg-accent-soft p-4"
          : "rounded-md border border-border bg-muted p-4"
      }
    >
      <div
        className={`text-xs font-medium uppercase tracking-wide ${
          emphasis ? "text-accent" : "text-muted-foreground"
        }`}
      >
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold tabular-nums text-foreground">{value}</div>
    </div>
  );
}

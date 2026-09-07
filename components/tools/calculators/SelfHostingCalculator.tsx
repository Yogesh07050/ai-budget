"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SelectInput } from "@/components/ui/SelectInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { NumberInput } from "@/components/ui/NumberInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { LineChart } from "@/components/ui/charts/LineChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  calculateSelfHostBreakEven,
  selfHostCurve,
} from "@/lib/calculations/self-host";
import { GPU_PRICING, findGpu, INFRA_PRICING_DISCLAIMER } from "@/lib/pricing/infrastructure";
import { MODEL_PRICING, findModelByKey, modelKey, blendedPricePerMillion } from "@/lib/pricing/models";
import { formatCompactNumber, formatPercentage } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = {
  tokens: 200_000_000,
  model: "openai:gpt-4o-mini",
  gpu: "a100-80",
  gpuCount: 1,
  hours: 730,
  tps: 800,
  ops: 500,
};

export function SelfHostingCalculator() {
  const { format } = useCurrency();
  const [tokens, setTokens] = useState(DEFAULTS.tokens);
  const [model, setModel] = useState(DEFAULTS.model);
  const [gpu, setGpu] = useState(DEFAULTS.gpu);
  const [gpuCount, setGpuCount] = useState(DEFAULTS.gpuCount);
  const [hours, setHours] = useState(DEFAULTS.hours);
  const [tps, setTps] = useState(String(DEFAULTS.tps));
  const [ops, setOps] = useState(String(DEFAULTS.ops));

  useEffect(() => {
    trackToolView("self-hosting-vs-api");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setTokens(d.tokens);
    setModel(d.model);
    setGpu(d.gpu);
    setGpuCount(d.gpuCount);
    setHours(d.hours);
    setTps(String(d.tps));
    setOps(String(d.ops));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({
      tokens,
      model,
      gpu,
      gpuCount,
      hours,
      tps: Number(tps) || 0,
      ops: Number(ops) || 0,
    }),
    [tokens, model, gpu, gpuCount, hours, tps, ops]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const pricing = findModelByKey(model) ?? MODEL_PRICING[0];
  const gpuSpec = findGpu(gpu) ?? GPU_PRICING[0];

  const input = useMemo(
    () => ({
      monthlyTokens: state.tokens,
      apiPricePerMillionTokens: blendedPricePerMillion(pricing),
      gpuHourlyUsd: gpuSpec.hourlyUsd * gpuCount,
      hoursPerMonth: state.hours,
      tokensPerSecond: state.tps,
      monthlyOpsCostUsd: state.ops,
    }),
    [state, pricing, gpuSpec, gpuCount]
  );

  const result = useMemo(() => calculateSelfHostBreakEven(input), [input]);
  const curve = useMemo(() => selfHostCurve(input), [input]);

  useEffect(() => {
    trackToolCalculation("self-hosting-vs-api");
  }, [result]);

  function reset() {
    setTokens(DEFAULTS.tokens);
    setModel(DEFAULTS.model);
    setGpu(DEFAULTS.gpu);
    setGpuCount(DEFAULTS.gpuCount);
    setHours(DEFAULTS.hours);
    setTps(String(DEFAULTS.tps));
    setOps(String(DEFAULTS.ops));
  }

  const verdictTone =
    result.recommendation === "self-host"
      ? "success"
      : result.recommendation === "api"
        ? "info"
        : "warning";

  const verdictText =
    result.recommendation === "self-host"
      ? `Self-hosting is cheaper by ${format(Math.abs(result.monthlySavingUsd))}/month at this volume.`
      : result.recommendation === "api"
        ? `The API is cheaper by ${format(Math.abs(result.monthlySavingUsd))}/month at this volume.`
        : "The two options are within 15% of each other — too close to justify the operational burden of self-hosting.";

  return (
    <Card>
      <div className="space-y-6">
        <SliderInput
          id="sh-tokens"
          label="Monthly token volume"
          value={tokens}
          onChange={setTokens}
          min={1_000_000}
          max={100_000_000_000}
          logarithmic
          displayValue={`${formatCompactNumber(tokens)} tokens`}
          helpText="Input + output combined."
        />

        <SelectInput
          id="sh-model"
          label="API model you'd otherwise use"
          value={model}
          onChange={setModel}
          options={MODEL_PRICING.map((m) => ({
            value: modelKey(m),
            label: `${m.providerName} — ${m.displayName}`,
          }))}
          helpText="Compared at a blended 3:1 input:output price."
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SelectInput
            id="sh-gpu"
            label="GPU"
            value={gpu}
            onChange={setGpu}
            options={GPU_PRICING.map((g) => ({
              value: g.id,
              label: `${g.name} — $${g.hourlyUsd}/hr`,
            }))}
          />
          <SliderInput
            id="sh-gpu-count"
            label="GPU count"
            value={gpuCount}
            onChange={setGpuCount}
            min={1}
            max={8}
            displayValue={`${gpuCount}×`}
          />
        </div>

        <SliderInput
          id="sh-hours"
          label="Hours running per month"
          value={hours}
          onChange={setHours}
          min={1}
          max={730}
          displayValue={hours >= 730 ? "730 (always on)" : `${hours} hrs`}
          helpText="Scale-to-zero saves money but adds cold-start latency."
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <NumberInput
            id="sh-tps"
            label="Throughput (tokens/sec)"
            value={tps}
            onChange={setTps}
            min={1}
            helpText="Sustained under load, with batching."
          />
          <NumberInput
            id="sh-ops"
            label="Monthly ops cost"
            value={ops}
            onChange={setOps}
            min={0}
            helpText="Engineering time to run it — the line most comparisons omit."
          />
        </div>

        <InfoBox tone={verdictTone}>{verdictText}</InfoBox>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-border bg-muted p-4">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              API cost / month
            </div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {format(result.apiMonthlyCost)}
            </div>
          </div>
          <div className="rounded-md border border-border bg-muted p-4">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Self-hosted / month
            </div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {format(result.selfHostMonthlyCost)}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {format(result.gpuMonthlyCost)} GPU + {format(Number(ops) || 0)} ops
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">Break-even</h3>
          <p className="mb-3 text-sm text-muted-foreground">
            {result.breakEvenTokens !== null
              ? `The two lines cross at about ${formatCompactNumber(result.breakEvenTokens)} tokens per month. Below that the API wins; above it, the GPU does.`
              : "No break-even exists at a zero API price."}
          </p>
          <LineChart
            series={[
              { name: "API (per token)", values: curve.apiSeries },
              { name: "Self-hosted (fixed)", values: curve.selfHostSeries },
            ]}
            xLabels={curve.labels}
            format={(v) => format(v)}
            xAxisLabel="Monthly tokens"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat
            label="Effective self-host rate"
            value={
              Number.isFinite(result.effectiveSelfHostPricePerMillion)
                ? `${format(result.effectiveSelfHostPricePerMillion)}/M`
                : "—"
            }
          />
          <Stat
            label="GPU capacity used"
            value={
              Number.isFinite(result.capacityUtilisation)
                ? formatPercentage(result.capacityUtilisation)
                : "—"
            }
          />
          <Stat
            label="Monthly capacity"
            value={`${formatCompactNumber(result.monthlyCapacityTokens)} tokens`}
          />
        </div>

        {result.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <InfoBox tone="info">{INFRA_PRICING_DISCLAIMER}</InfoBox>

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="self-hosting-vs-api" />
          <ResetButton onClick={reset} />
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-muted p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold tabular-nums text-foreground">{value}</div>
    </div>
  );
}

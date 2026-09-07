"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SelectInput } from "@/components/ui/SelectInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { BreakdownChart } from "@/components/ui/charts/BreakdownChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { calculateRouterCost } from "@/lib/calculations/router";
import { MODEL_PRICING, findModelByKey, modelKey } from "@/lib/pricing/models";
import { formatCompactNumber, formatNumber, formatPercentage } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = {
  baseline: "anthropic:claude-opus-5",
  cheap: "anthropic:claude-haiku-4-5",
  mid: "anthropic:claude-sonnet-5",
  expensive: "anthropic:claude-opus-5",
  cheapShare: 60,
  midShare: 30,
  input: 1500,
  output: 500,
  requests: 500_000,
};

export function ModelRouterCalculator() {
  const { format } = useCurrency();
  const [baseline, setBaseline] = useState(DEFAULTS.baseline);
  const [cheap, setCheap] = useState(DEFAULTS.cheap);
  const [mid, setMid] = useState(DEFAULTS.mid);
  const [expensive, setExpensive] = useState(DEFAULTS.expensive);
  const [cheapShare, setCheapShare] = useState(DEFAULTS.cheapShare);
  const [midShare, setMidShare] = useState(DEFAULTS.midShare);
  const [input, setInput] = useState(DEFAULTS.input);
  const [output, setOutput] = useState(DEFAULTS.output);
  const [requests, setRequests] = useState(DEFAULTS.requests);

  useEffect(() => {
    trackToolView("model-router-calculator");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setBaseline(d.baseline);
    setCheap(d.cheap);
    setMid(d.mid);
    setExpensive(d.expensive);
    setCheapShare(d.cheapShare);
    setMidShare(d.midShare);
    setInput(d.input);
    setOutput(d.output);
    setRequests(d.requests);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({
      baseline,
      cheap,
      mid,
      expensive,
      cheapShare,
      midShare,
      input,
      output,
      requests,
    }),
    [baseline, cheap, mid, expensive, cheapShare, midShare, input, output, requests]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  // The expensive tier absorbs whatever is left, so the three shares always
  // sum to 100 without the user having to balance them by hand.
  const expensiveShare = Math.max(0, 100 - cheapShare - midShare);

  const result = useMemo(() => {
    const baselinePricing = findModelByKey(baseline) ?? MODEL_PRICING[0];
    const legs = [
      { pricing: findModelByKey(cheap) ?? MODEL_PRICING[0], share: cheapShare / 100, label: "Easy → economy" },
      { pricing: findModelByKey(mid) ?? MODEL_PRICING[0], share: midShare / 100, label: "Medium → balanced" },
      {
        pricing: findModelByKey(expensive) ?? MODEL_PRICING[0],
        share: expensiveShare / 100,
        label: "Hard → frontier",
      },
    ];
    return calculateRouterCost({
      legs,
      inputTokens: input,
      outputTokens: output,
      requestsPerMonth: requests,
      baseline: baselinePricing,
    });
  }, [baseline, cheap, mid, expensive, cheapShare, midShare, expensiveShare, input, output, requests]);

  useEffect(() => {
    trackToolCalculation("model-router-calculator");
  }, [result]);

  const modelOptions = MODEL_PRICING.map((m) => ({
    value: modelKey(m),
    label: `${m.providerName} — ${m.displayName}`,
  }));

  return (
    <Card>
      <div className="space-y-6">
        <SelectInput
          id="router-baseline"
          label="Baseline: the one model you'd use for everything"
          value={baseline}
          onChange={setBaseline}
          options={modelOptions}
        />

        <div className="space-y-5 rounded-lg border border-border bg-muted p-4">
          <h3 className="text-sm font-semibold text-foreground">Your routing tiers</h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectInput id="router-cheap" label="Easy requests →" value={cheap} onChange={setCheap} options={modelOptions} />
            <SliderInput
              id="router-cheap-share"
              label="Share of traffic"
              value={cheapShare}
              onChange={(v) => setCheapShare(Math.min(v, 100 - midShare))}
              min={0}
              max={100}
              displayValue={`${cheapShare}%`}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectInput id="router-mid" label="Medium requests →" value={mid} onChange={setMid} options={modelOptions} />
            <SliderInput
              id="router-mid-share"
              label="Share of traffic"
              value={midShare}
              onChange={(v) => setMidShare(Math.min(v, 100 - cheapShare))}
              min={0}
              max={100}
              displayValue={`${midShare}%`}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectInput
              id="router-expensive"
              label="Hard requests →"
              value={expensive}
              onChange={setExpensive}
              options={modelOptions}
            />
            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <span className="text-sm font-medium text-foreground">Share of traffic</span>
                <span className="text-sm font-semibold tabular-nums text-foreground">
                  {expensiveShare}%
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Whatever the first two tiers don&apos;t take.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <SliderInput
            id="router-input"
            label="Input tokens"
            value={input}
            onChange={setInput}
            min={0}
            max={100_000}
            step={100}
            displayValue={formatNumber(input)}
          />
          <SliderInput
            id="router-output"
            label="Output tokens"
            value={output}
            onChange={setOutput}
            min={0}
            max={20_000}
            step={50}
            displayValue={formatNumber(output)}
          />
          <SliderInput
            id="router-requests"
            label="Requests / month"
            value={requests}
            onChange={setRequests}
            min={1000}
            max={100_000_000}
            logarithmic
            displayValue={formatCompactNumber(requests)}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Single model" value={format(result.baselineMonthlyUsd)} />
          <Stat label="With routing" value={format(result.blendedMonthlyUsd)} />
          <Stat
            label="Monthly saving"
            value={`${format(result.monthlySavingUsd)} (${formatPercentage(result.savingPercentage)})`}
            emphasis
          />
        </div>

        <BreakdownChart
          title="Where the routed spend goes"
          items={result.legs.map((leg) => ({
            label: `${leg.label} — ${leg.pricing.displayName}`,
            valueUsd: leg.monthlyCostUsd,
          }))}
          format={(usd) => format(usd)}
        />

        <InfoBox tone="info">
          Blended rate across the whole mix:{" "}
          <strong>{format(result.blendedPricePerMillion)} per million tokens</strong>, versus{" "}
          {format(
            (findModelByKey(baseline)?.inputPricePerMillionTokens ?? 0) * 0.75 +
              (findModelByKey(baseline)?.outputPricePerMillionTokens ?? 0) * 0.25
          )}{" "}
          for the baseline model alone.
        </InfoBox>

        {result.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="model-router-calculator" />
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

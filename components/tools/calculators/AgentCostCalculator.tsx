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
import { calculateAgentCost } from "@/lib/calculations/agent";
import { MODEL_PRICING, findModelByKey, modelKey } from "@/lib/pricing/models";
import { formatNumber, formatPercentage } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = {
  model: "anthropic:claude-sonnet-5",
  system: 2000,
  request: 300,
  output: 400,
  toolResult: 800,
  toolCalls: 1,
  steps: 12,
  runs: 5000,
  cache: 0,
};

export function AgentCostCalculator() {
  const { format } = useCurrency();
  const [model, setModel] = useState(DEFAULTS.model);
  const [system, setSystem] = useState(DEFAULTS.system);
  const [request, setRequest] = useState(String(DEFAULTS.request));
  const [output, setOutput] = useState(String(DEFAULTS.output));
  const [toolResult, setToolResult] = useState(String(DEFAULTS.toolResult));
  const [toolCalls, setToolCalls] = useState(String(DEFAULTS.toolCalls));
  const [steps, setSteps] = useState(DEFAULTS.steps);
  const [runs, setRuns] = useState(DEFAULTS.runs);
  const [cache, setCache] = useState(DEFAULTS.cache);

  useEffect(() => {
    trackToolView("agent-cost-calculator");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setModel(d.model);
    setSystem(d.system);
    setRequest(String(d.request));
    setOutput(String(d.output));
    setToolResult(String(d.toolResult));
    setToolCalls(String(d.toolCalls));
    setSteps(d.steps);
    setRuns(d.runs);
    setCache(d.cache);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({
      model,
      system,
      request: Number(request) || 0,
      output: Number(output) || 0,
      toolResult: Number(toolResult) || 0,
      toolCalls: Number(toolCalls) || 0,
      steps,
      runs,
      cache,
    }),
    [model, system, request, output, toolResult, toolCalls, steps, runs, cache]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const pricing = findModelByKey(model) ?? MODEL_PRICING[0];

  const result = useMemo(
    () =>
      calculateAgentCost({
        systemPromptTokens: state.system,
        initialRequestTokens: state.request,
        outputTokensPerStep: state.output,
        toolResultTokens: state.toolResult,
        toolCallsPerStep: state.toolCalls,
        stepsPerRun: state.steps,
        runsPerMonth: state.runs,
        pricing,
        cacheHitRate: state.cache / 100,
      }),
    [state, pricing]
  );

  useEffect(() => {
    trackToolCalculation("agent-cost-calculator");
  }, [result]);

  function reset() {
    setModel(DEFAULTS.model);
    setSystem(DEFAULTS.system);
    setRequest(String(DEFAULTS.request));
    setOutput(String(DEFAULTS.output));
    setToolResult(String(DEFAULTS.toolResult));
    setToolCalls(String(DEFAULTS.toolCalls));
    setSteps(DEFAULTS.steps);
    setRuns(DEFAULTS.runs);
    setCache(DEFAULTS.cache);
  }

  return (
    <Card>
      <div className="space-y-6">
        <SelectInput
          id="agent-model"
          label="Model"
          value={model}
          onChange={setModel}
          options={MODEL_PRICING.map((m) => ({
            value: modelKey(m),
            label: `${m.providerName} — ${m.displayName}${m.verified ? "" : " (unverified rate)"}`,
          }))}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SliderInput
            id="agent-system"
            label="System prompt + tool definitions"
            value={system}
            onChange={setSystem}
            min={0}
            max={50_000}
            step={100}
            displayValue={`${formatNumber(system)} tokens`}
            helpText="Re-sent on every single step."
          />
          <SliderInput
            id="agent-steps"
            label="Steps per run"
            value={steps}
            onChange={setSteps}
            min={1}
            max={100}
            displayValue={`${steps} steps`}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <NumberInput
            id="agent-request"
            label="Initial request tokens"
            value={request}
            onChange={setRequest}
            min={0}
          />
          <NumberInput
            id="agent-output"
            label="Output tokens / step"
            value={output}
            onChange={setOutput}
            min={0}
          />
          <NumberInput
            id="agent-tool-result"
            label="Tool result tokens"
            value={toolResult}
            onChange={setToolResult}
            min={0}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <NumberInput
            id="agent-tool-calls"
            label="Tool calls / step"
            value={toolCalls}
            onChange={setToolCalls}
            min={0}
          />
          <SliderInput
            id="agent-runs"
            label="Agent runs / month"
            value={runs}
            onChange={setRuns}
            min={1}
            max={1_000_000}
            logarithmic
            displayValue={formatNumber(runs)}
          />
        </div>

        <SliderInput
          id="agent-cache"
          label="Prompt cache hit rate"
          value={cache}
          onChange={setCache}
          min={0}
          max={100}
          displayValue={`${cache}%`}
          helpText="Agents re-send a stable prefix every step — the ideal case for caching."
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
            <div className="text-xs font-medium uppercase tracking-wide text-accent">
              Monthly cost
            </div>
            <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
              {format(result.monthlyCostUsd)}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              {format(result.costPerRunUsd)} per agent run
            </div>
          </div>

          <div className="rounded-lg border border-warning-border bg-warning p-5">
            <div className="text-xs font-medium uppercase tracking-wide text-warning-foreground">
              Context growth multiplier
            </div>
            <div className="mt-1 text-3xl font-bold tabular-nums text-warning-foreground">
              {result.quadraticMultiplier.toFixed(1)}×
            </div>
            <div className="mt-1 text-sm text-warning-foreground opacity-90">
              vs a naive {format(result.naiveEstimatePerRunUsd)}/run estimate
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">
            Cumulative cost across one run
          </h3>
          <p className="mb-3 text-sm text-muted-foreground">
            Each step re-sends everything before it, so the curve bends upward — the cost of step
            20 is many times the cost of step 1.
          </p>
          <LineChart
            series={[
              {
                name: "Cumulative cost",
                values: result.steps.map((s) => s.cumulativeCostUsd),
              },
            ]}
            xLabels={result.steps.map((s) => String(s.step))}
            format={(v) => format(v)}
            xAxisLabel="Step"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Input tokens / run" value={formatNumber(result.totalInputTokensPerRun)} />
          <Stat label="Output tokens / run" value={formatNumber(result.totalOutputTokensPerRun)} />
          <Stat
            label="Saved by caching"
            value={`${format(result.cacheSavingUsd * runs)} / mo`}
          />
        </div>

        {cache > 0 && (
          <InfoBox tone="success">
            At a {cache}% hit rate, caching cuts {formatPercentage(
              result.costWithoutCachingUsd > 0
                ? (result.cacheSavingUsd / result.costWithoutCachingUsd) * 100
                : 0
            )}{" "}
            off this agent&apos;s bill.
          </InfoBox>
        )}

        {result.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="agent-cost-calculator" />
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

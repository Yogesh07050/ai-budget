"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SelectInput } from "@/components/ui/SelectInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { BreakdownChart } from "@/components/ui/charts/BreakdownChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  calculateVram,
  inferArchitecture,
  QUANTIZATION_LABELS,
  type Quantization,
} from "@/lib/calculations/vram";
import { OPEN_WEIGHTS_MODELS } from "@/lib/pricing/models";
import { INFRA_PRICING_DISCLAIMER } from "@/lib/pricing/infrastructure";
import { formatNumber } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = {
  params: 70,
  quant: "int4" as Quantization,
  context: 8192,
  concurrent: 1,
};

const PRESETS = [
  { label: "Llama 3.1 8B", params: 8 },
  { label: "Mistral Small 24B", params: 24 },
  { label: "Llama 3.3 70B", params: 70 },
  { label: "Qwen 2.5 72B", params: 72 },
  { label: "Mistral Large 123B", params: 123 },
  { label: "Llama 3.1 405B", params: 405 },
];

export function GpuVramCalculator() {
  const { format } = useCurrency();
  const [params, setParams] = useState(DEFAULTS.params);
  const [quant, setQuant] = useState<Quantization>(DEFAULTS.quant);
  const [context, setContext] = useState(DEFAULTS.context);
  const [concurrent, setConcurrent] = useState(DEFAULTS.concurrent);

  useEffect(() => {
    trackToolView("gpu-vram-calculator");
    const decoded = decodeShareState(window.location.search, DEFAULTS);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from a shared link
    setParams(decoded.params);
    setQuant(decoded.quant as Quantization);
    setContext(decoded.context);
    setConcurrent(decoded.concurrent);
  }, []);

  const state = useMemo(
    () => ({ params, quant, context, concurrent }),
    [params, quant, context, concurrent]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const result = useMemo(() => {
    const arch = inferArchitecture(params);
    return calculateVram({
      paramsB: params,
      quantization: quant,
      contextTokens: context,
      concurrentRequests: concurrent,
      ...arch,
    });
  }, [params, quant, context, concurrent]);

  useEffect(() => {
    trackToolCalculation("gpu-vram-calculator");
  }, [result]);

  function reset() {
    setParams(DEFAULTS.params);
    setQuant(DEFAULTS.quant);
    setContext(DEFAULTS.context);
    setConcurrent(DEFAULTS.concurrent);
  }

  const cheapest = result.fittingGpus[0];

  return (
    <Card>
      <div className="space-y-6">
        <div>
          <span className="mb-2 block text-sm font-medium text-foreground">Common models</span>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setParams(preset.params)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  params === preset.params
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted-foreground hover:border-accent/40 hover:text-foreground"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <SliderInput
          id="vram-params"
          label="Model size"
          value={params}
          onChange={setParams}
          min={1}
          max={700}
          logarithmic
          displayValue={`${params}B parameters`}
        />

        <SelectInput
          id="vram-quant"
          label="Quantization"
          value={quant}
          onChange={(v) => setQuant(v as Quantization)}
          options={(Object.keys(QUANTIZATION_LABELS) as Quantization[]).map((q) => ({
            value: q,
            label: QUANTIZATION_LABELS[q],
          }))}
          helpText="Lower precision trades quality for memory. INT4 roughly quarters the weights versus FP16."
        />

        <SliderInput
          id="vram-context"
          label="Context length"
          value={context}
          onChange={setContext}
          min={512}
          max={1_000_000}
          logarithmic
          displayValue={`${formatNumber(context)} tokens`}
          helpText="The KV cache grows linearly with context — this is what breaks the 'it fits' assumption."
        />

        <SliderInput
          id="vram-concurrent"
          label="Concurrent requests"
          value={concurrent}
          onChange={setConcurrent}
          min={1}
          max={256}
          logarithmic
          displayValue={`${concurrent} sequences`}
        />

        <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-accent">
            Total VRAM required
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
            {result.totalGb.toFixed(1)} GB
          </div>
          {cheapest && (
            <div className="mt-2 text-sm text-muted-foreground">
              Cheapest fit: {cheapest.count}× {cheapest.gpu.name} — {format(cheapest.hourlyUsd)}/hr,
              about {format(cheapest.monthlyUsd)}/month running 24/7.
            </div>
          )}
        </div>

        <BreakdownChart
          title="Where the memory goes"
          items={[
            { label: "Model weights", valueUsd: result.weightsGb },
            { label: "KV cache", valueUsd: result.kvCacheGb },
            { label: "Runtime overhead", valueUsd: result.overheadGb },
          ]}
          format={(gb) => `${gb.toFixed(1)} GB`}
        />

        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">GPU options</h3>
          {result.fittingGpus.length === 0 ? (
            <InfoBox tone="error">
              No configuration of 8 or fewer GPUs holds this model. You need multi-node inference.
            </InfoBox>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th scope="col" className="py-2 pr-4 font-medium">GPU</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Needed</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Total VRAM</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Per hour</th>
                    <th scope="col" className="py-2 text-right font-medium">Per month</th>
                  </tr>
                </thead>
                <tbody>
                  {result.fittingGpus.map((fit) => (
                    <tr key={fit.gpu.id} className="border-b border-border/60">
                      <th scope="row" className="py-2 pr-4 text-left font-normal text-foreground">
                        {fit.gpu.name}
                        <span className="block text-xs text-muted-foreground">{fit.gpu.provider}</span>
                      </th>
                      <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                        {fit.count}×
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                        {fit.totalVramGb} GB
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums text-foreground">
                        {format(fit.hourlyUsd)}
                      </td>
                      <td className="py-2 text-right tabular-nums text-foreground">
                        {format(fit.monthlyUsd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {result.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <InfoBox tone="info">
          {INFRA_PRICING_DISCLAIMER} Architecture (layers, hidden size, GQA ratio) is inferred from
          parameter count using Llama-family shapes — exact configs vary by model.
          {OPEN_WEIGHTS_MODELS.length > 0 && " Open-weights models in our pricing database can be self-hosted."}
        </InfoBox>

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="gpu-vram-calculator" />
          <ResetButton onClick={reset} />
        </div>
      </div>
    </Card>
  );
}

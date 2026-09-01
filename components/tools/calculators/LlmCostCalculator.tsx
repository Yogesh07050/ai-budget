"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { NumberInput } from "@/components/ui/NumberInput";
import { SelectInput } from "@/components/ui/SelectInput";
import { ResultGrid } from "@/components/ui/ResultGrid";
import { CopyButton } from "@/components/ui/CopyButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { InfoBox } from "@/components/ui/InfoBox";
import { validateNumberInput } from "@/lib/validation/number";
import { calculateLlmCost } from "@/lib/calculations/llm-cost";
import { MODEL_PRICING, PRICING_DISCLAIMER } from "@/lib/pricing/models";
import { formatNumber, formatUSD } from "@/lib/utils/format";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { trackToolCalculation, trackToolView, trackCopyResult } from "@/lib/analytics";

const DEFAULTS = { inputTokens: "500", outputTokens: "500", requests: "1000" };

export function LlmCostCalculator() {
  const { format } = useCurrency();
  const [modelKey, setModelKey] = useState(`${MODEL_PRICING[0].provider}:${MODEL_PRICING[0].model}`);
  const [inputTokens, setInputTokens] = useState(DEFAULTS.inputTokens);
  const [outputTokens, setOutputTokens] = useState(DEFAULTS.outputTokens);
  const [requests, setRequests] = useState(DEFAULTS.requests);

  useEffect(() => {
    trackToolView("llm-cost-calculator");
  }, []);

  const pricing = useMemo(
    () => MODEL_PRICING.find((m) => `${m.provider}:${m.model}` === modelKey) ?? MODEL_PRICING[0],
    [modelKey]
  );

  const inputTokensV = validateNumberInput(inputTokens, "Input tokens", { allowZero: true });
  const outputTokensV = validateNumberInput(outputTokens, "Output tokens", { allowZero: true });
  const requestsV = validateNumberInput(requests, "Requests", { allowZero: false });

  const hasError = Boolean(inputTokensV.error || outputTokensV.error || requestsV.error);

  const result = useMemo(() => {
    if (hasError) return null;
    return calculateLlmCost({
      inputTokens: inputTokensV.value,
      outputTokens: outputTokensV.value,
      requests: requestsV.value,
      pricing,
    });
  }, [hasError, inputTokensV.value, outputTokensV.value, requestsV.value, pricing]);

  useEffect(() => {
    if (result) trackToolCalculation("llm-cost-calculator");
  }, [result]);

  function reset() {
    setInputTokens(DEFAULTS.inputTokens);
    setOutputTokens(DEFAULTS.outputTokens);
    setRequests(DEFAULTS.requests);
  }

  return (
    <Card>
      <div className="space-y-5">
        <SelectInput
          id="llm-model"
          label="Provider / model"
          value={modelKey}
          onChange={setModelKey}
          options={MODEL_PRICING.map((m) => ({
            value: `${m.provider}:${m.model}`,
            label: `${m.providerName} — ${m.displayName}`,
          }))}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <NumberInput
            id="llm-input-tokens"
            label="Input tokens / request"
            value={inputTokens}
            onChange={setInputTokens}
            min={0}
            error={inputTokensV.error}
          />
          <NumberInput
            id="llm-output-tokens"
            label="Output tokens / request"
            value={outputTokens}
            onChange={setOutputTokens}
            min={0}
            error={outputTokensV.error}
          />
          <NumberInput
            id="llm-requests"
            label="Requests"
            value={requests}
            onChange={setRequests}
            min={1}
            error={requestsV.error}
          />
        </div>

        {result ? (
          <ResultGrid
            items={[
              { label: "Input cost", value: format(result.inputCost) },
              { label: "Output cost", value: format(result.outputCost) },
              { label: "Total cost", value: format(result.totalCost), emphasis: true },
              { label: "Cost / request", value: format(result.costPerRequest) },
              { label: "Cost / 1K requests", value: format(result.costPer1KRequests) },
              { label: "Cost / 1M requests", value: format(result.costPer1MRequests) },
            ]}
          />
        ) : (
          <InfoBox tone="error">Fix the errors above to see a cost estimate.</InfoBox>
        )}

        <InfoBox tone="warning">
          {PRICING_DISCLAIMER} Source rate: {formatUSD(pricing.inputPricePerMillionTokens)} /{" "}
          {formatUSD(pricing.outputPricePerMillionTokens)} per 1M tokens (input/output),
          verified {pricing.lastUpdated} against{" "}
          <a href={pricing.source} target="_blank" rel="noreferrer" className="underline">
            the provider&apos;s pricing page
          </a>
          . Context window: {formatNumber(pricing.contextWindowTokens)} tokens.
          {pricing.notes && ` ${pricing.notes}`}
        </InfoBox>

        <div className="flex gap-3">
          <CopyButton
            getText={() => (result ? `Total estimated cost: ${format(result.totalCost)}` : "")}
            onCopy={() => trackCopyResult("llm-cost-calculator")}
          />
          <ResetButton onClick={reset} />
        </div>
      </div>
    </Card>
  );
}

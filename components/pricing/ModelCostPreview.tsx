"use client";

import { useMemo, useState } from "react";
import { SliderInput } from "@/components/ui/SliderInput";
import { ResultGrid } from "@/components/ui/ResultGrid";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { calculateLlmCost } from "@/lib/calculations/llm-cost";
import { formatCompactNumber, formatNumber } from "@/lib/utils/format";
import type { ModelPricing } from "@/lib/types";

/**
 * A compact, pre-filled cost calculator embedded on each model's landing
 * page — so the page answers "what will this cost me?" without a click
 * through to a separate tool.
 */
export function ModelCostPreview({ model }: { model: ModelPricing }) {
  const { format } = useCurrency();
  const [inputTokens, setInputTokens] = useState(1000);
  const [outputTokens, setOutputTokens] = useState(500);
  const [requests, setRequests] = useState(100_000);

  const result = useMemo(
    () =>
      calculateLlmCost({
        inputTokens,
        outputTokens,
        requests,
        pricing: model,
      }),
    [inputTokens, outputTokens, requests, model]
  );

  return (
    <div className="rounded-lg border border-border bg-card p-6">
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <SliderInput
            id="mcp-input"
            label="Input tokens"
            value={inputTokens}
            onChange={setInputTokens}
            min={0}
            max={100_000}
            step={100}
            displayValue={formatNumber(inputTokens)}
          />
          <SliderInput
            id="mcp-output"
            label="Output tokens"
            value={outputTokens}
            onChange={setOutputTokens}
            min={0}
            max={20_000}
            step={50}
            displayValue={formatNumber(outputTokens)}
          />
          <SliderInput
            id="mcp-requests"
            label="Requests / month"
            value={requests}
            onChange={setRequests}
            min={1000}
            max={100_000_000}
            logarithmic
            displayValue={formatCompactNumber(requests)}
          />
        </div>

        <ResultGrid
          items={[
            { label: "Monthly cost", value: format(result.totalCost), emphasis: true },
            { label: "Input cost", value: format(result.inputCost) },
            { label: "Output cost", value: format(result.outputCost) },
            { label: "Cost / request", value: format(result.costPerRequest) },
            { label: "Cost / 1K requests", value: format(result.costPer1KRequests) },
          ]}
        />
      </div>
    </div>
  );
}

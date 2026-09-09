"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SelectInput } from "@/components/ui/SelectInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { calculateLlmCost } from "@/lib/calculations/llm-cost";
import { MODEL_PRICING, findModelByKey, modelKey } from "@/lib/pricing/models";
import { formatCompactNumber, formatNumber } from "@/lib/utils/format";

/**
 * A working calculator in the hero.
 *
 * The homepage used to be a headline, two buttons, and a feature grid —
 * every visitor had to click before seeing anything useful. Putting a live
 * calculation above the fold takes time-to-value to zero.
 */
export function HeroCalculator() {
  const { format } = useCurrency();
  const [model, setModel] = useState("openai:gpt-4o-mini");
  const [inputTokens, setInputTokens] = useState(1000);
  const [outputTokens, setOutputTokens] = useState(500);
  const [requests, setRequests] = useState(100_000);

  const pricing = findModelByKey(model) ?? MODEL_PRICING[0];

  const result = useMemo(
    () => calculateLlmCost({ inputTokens, outputTokens, requests, pricing }),
    [inputTokens, outputTokens, requests, pricing]
  );

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="space-y-5">
        <SelectInput
          id="hero-model"
          label="Model"
          value={model}
          onChange={setModel}
          options={MODEL_PRICING.filter((m) => m.verified).map((m) => ({
            value: modelKey(m),
            label: `${m.providerName} — ${m.displayName}`,
          }))}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SliderInput
            id="hero-input"
            label="Input tokens"
            value={inputTokens}
            onChange={setInputTokens}
            min={0}
            max={50_000}
            step={100}
            displayValue={formatNumber(inputTokens)}
          />
          <SliderInput
            id="hero-output"
            label="Output tokens"
            value={outputTokens}
            onChange={setOutputTokens}
            min={0}
            max={10_000}
            step={50}
            displayValue={formatNumber(outputTokens)}
          />
        </div>

        <SliderInput
          id="hero-requests"
          label="Requests per month"
          value={requests}
          onChange={setRequests}
          min={1000}
          max={100_000_000}
          logarithmic
          displayValue={formatCompactNumber(requests)}
        />

        <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-accent">
            Estimated monthly cost
          </div>
          <div className="mt-1 text-4xl font-bold tabular-nums text-foreground">
            <AnimatedNumber value={result.totalCost} format={format} />
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            {format(result.costPerRequest)} per request ·{" "}
            {format(result.costPer1KRequests)} per 1,000
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Model calls only.{" "}
          <Link href="/planner" className="font-medium text-foreground underline underline-offset-2">
            The planner
          </Link>{" "}
          adds embeddings, vector storage, and infrastructure.
        </p>
      </div>
    </div>
  );
}

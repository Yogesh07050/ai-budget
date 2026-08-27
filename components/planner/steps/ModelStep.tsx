"use client";

import { useState } from "react";
import type { PlannerState } from "@/lib/planner/types";
import { SelectInput } from "@/components/ui/SelectInput";
import { PlannerNumberField } from "@/components/planner/PlannerNumberField";
import { InfoBox } from "@/components/ui/InfoBox";
import { MODEL_PRICING, PRICING_DISCLAIMER } from "@/lib/pricing/models";
import { formatUSD, formatNumber } from "@/lib/utils/format";

interface ModelStepProps {
  state: PlannerState;
  onChange: (updater: (state: PlannerState) => PlannerState) => void;
}

export function ModelStep({ state, onChange }: ModelStepProps) {
  const [overrideOpen, setOverrideOpen] = useState(
    state.llmModel.overrideInputPrice !== undefined || state.llmModel.overrideOutputPrice !== undefined
  );

  const modelKey = `${state.llmModel.provider}:${state.llmModel.model}`;
  const pricing = MODEL_PRICING.find((m) => `${m.provider}:${m.model}` === modelKey) ?? MODEL_PRICING[0];

  function selectModel(key: string) {
    const [provider, model] = key.split(":");
    onChange((prev) => ({
      ...prev,
      llmModel: { provider, model, overrideInputPrice: undefined, overrideOutputPrice: undefined },
    }));
    setOverrideOpen(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Which model will you use?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Not sure? Compare options on the{" "}
          <a href="/tools/model-comparison" className="underline underline-offset-2">
            Model Comparison
          </a>{" "}
          tool.
        </p>
      </div>

      <SelectInput
        id="planner-model"
        label="Provider / model"
        value={modelKey}
        onChange={selectModel}
        options={MODEL_PRICING.map((m) => ({
          value: `${m.provider}:${m.model}`,
          label: `${m.providerName} — ${m.displayName}`,
        }))}
      />

      <InfoBox tone="info">
        {formatUSD(pricing.inputPricePerMillionTokens)} / {formatUSD(pricing.outputPricePerMillionTokens)}{" "}
        per 1M tokens (input/output). Context window: {formatNumber(pricing.contextWindowTokens)} tokens.
      </InfoBox>

      <details
        className="rounded-md border border-border"
        open={overrideOpen}
        onToggle={(e) => setOverrideOpen(e.currentTarget.open)}
      >
        <summary className="cursor-pointer list-none p-4 text-sm font-medium text-foreground marker:content-none">
          Advanced: override pricing manually
        </summary>
        <div className="grid grid-cols-1 gap-5 border-t border-border p-4 sm:grid-cols-2">
          <PlannerNumberField
            id="planner-override-input"
            label="Input price ($ / 1M tokens)"
            value={state.llmModel.overrideInputPrice ?? pricing.inputPricePerMillionTokens}
            onChange={(v) =>
              onChange((prev) => ({ ...prev, llmModel: { ...prev.llmModel, overrideInputPrice: v } }))
            }
            min={0}
            allowZero
          />
          <PlannerNumberField
            id="planner-override-output"
            label="Output price ($ / 1M tokens)"
            value={state.llmModel.overrideOutputPrice ?? pricing.outputPricePerMillionTokens}
            onChange={(v) =>
              onChange((prev) => ({ ...prev, llmModel: { ...prev.llmModel, overrideOutputPrice: v } }))
            }
            min={0}
            allowZero
          />
        </div>
      </details>

      <InfoBox tone="warning">{PRICING_DISCLAIMER}</InfoBox>
    </div>
  );
}

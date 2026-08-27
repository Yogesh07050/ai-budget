"use client";

import { useState } from "react";
import type { PlannerState } from "@/lib/planner/types";
import { PlannerNumberField } from "@/components/planner/PlannerNumberField";
import { InfoBox } from "@/components/ui/InfoBox";
import { formatNumber } from "@/lib/utils/format";

interface UsageStepProps {
  state: PlannerState;
  onChange: (updater: (state: PlannerState) => PlannerState) => void;
}

export function UsageStep({ state, onChange }: UsageStepProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const { usage } = state;

  function setUsage(patch: Partial<PlannerState["usage"]>) {
    onChange((prev) => ({ ...prev, usage: { ...prev.usage, ...patch } }));
  }

  const requestsPerDay = (usage.monthlyUsers * usage.requestsPerUserPerMonth) / 30;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">How will people use it?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Rough numbers are fine — you&apos;re estimating a budget, not booking an invoice.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <PlannerNumberField
          id="usage-users"
          label="Monthly active users"
          value={usage.monthlyUsers}
          onChange={(v) => setUsage({ monthlyUsers: v })}
          min={1}
        />
        <PlannerNumberField
          id="usage-requests"
          label="Requests / user / month"
          value={usage.requestsPerUserPerMonth}
          onChange={(v) => setUsage({ requestsPerUserPerMonth: v })}
          min={1}
        />
        <PlannerNumberField
          id="usage-input-tokens"
          label="Avg. input tokens / request"
          value={usage.avgInputTokens}
          onChange={(v) => setUsage({ avgInputTokens: v })}
          min={0}
          allowZero
          helpText="Input tokens = text sent to the model (prompt, history, retrieved context)."
        />
        <PlannerNumberField
          id="usage-output-tokens"
          label="Avg. output tokens / request"
          value={usage.avgOutputTokens}
          onChange={(v) => setUsage({ avgOutputTokens: v })}
          min={0}
          allowZero
          helpText="Output tokens = text the model generates in response."
        />
      </div>

      <InfoBox tone="info">
        That&apos;s roughly <strong>{formatNumber(Math.round(requestsPerDay))} requests/day</strong> at
        this volume.
      </InfoBox>

      <details
        className="rounded-md border border-border"
        open={advancedOpen}
        onToggle={(e) => setAdvancedOpen(e.currentTarget.open)}
      >
        <summary className="cursor-pointer list-none p-4 text-sm font-medium text-foreground marker:content-none">
          Advanced: peak traffic
        </summary>
        <div className="border-t border-border p-4">
          <PlannerNumberField
            id="usage-peak"
            label="Peak traffic multiplier"
            value={usage.peakMultiplier}
            onChange={(v) => setUsage({ peakMultiplier: v })}
            min={1}
            helpText="Used for the high end of your budget range — e.g. 2 means peak traffic can run at 2x your average."
          />
        </div>
      </details>
    </div>
  );
}

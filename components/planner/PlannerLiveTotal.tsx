"use client";

import { useCurrency } from "@/components/providers/CurrencyProvider";
import { BreakdownChart } from "@/components/ui/charts/BreakdownChart";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import type { PlannerBudgetResult } from "@/lib/planner/types";

/**
 * A running cost total, visible from the first step of the wizard.
 *
 * The planner previously revealed its number only at step 6, which made the
 * first five steps feel like a form queue with no feedback. Showing the
 * estimate updating as you type turns the same inputs into a cockpit — and
 * makes it obvious which input actually moves the total.
 */
export function PlannerLiveTotal({
  result,
  showBreakdown = true,
}: {
  result: PlannerBudgetResult;
  showBreakdown?: boolean;
}) {
  const { format } = useCurrency();

  const items = [
    { label: "LLM", valueUsd: result.llmCostUsd },
    { label: "Embeddings", valueUsd: result.embeddingCostUsd },
    { label: "Infrastructure", valueUsd: result.infrastructureCostUsd },
  ].filter((item) => item.valueUsd > 0);

  return (
    <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
      <div className="text-xs font-medium uppercase tracking-wide text-accent">
        Estimated monthly cost
      </div>
      <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
        <AnimatedNumber
          value={result.totalExpectedUsd}
          format={(v) => format(v, { maximumFractionDigits: 0 })}
        />
      </div>
      <div className="mt-1 text-xs text-muted-foreground">
        {format(result.totalLowUsd, { maximumFractionDigits: 0 })} –{" "}
        {format(result.totalHighUsd, { maximumFractionDigits: 0 })} likely range
      </div>

      {showBreakdown && items.length > 0 && (
        <div className="mt-4 border-t border-accent/20 pt-4">
          <BreakdownChart items={items} format={(usd) => format(usd, { maximumFractionDigits: 0 })} />
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-accent/20 pt-4 text-xs">
        <div>
          <div className="text-muted-foreground">Per user</div>
          <div className="mt-0.5 font-semibold tabular-nums text-foreground">
            {format(result.costPerUserUsd)}
          </div>
        </div>
        <div>
          <div className="text-muted-foreground">Per request</div>
          <div className="mt-0.5 font-semibold tabular-nums text-foreground">
            {format(result.costPerRequestUsd)}
          </div>
        </div>
      </div>
    </div>
  );
}

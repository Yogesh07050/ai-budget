import type { PlannerRecommendation } from "@/lib/planner/types";
import { InfoBox } from "@/components/ui/InfoBox";
import { useCurrency } from "@/components/providers/CurrencyProvider";

interface OptimizationStepProps {
  recommendations: PlannerRecommendation[];
}

export function OptimizationStep({ recommendations }: OptimizationStepProps) {
  const { format } = useCurrency();
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Optimization opportunities</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Rule-based suggestions from your current assumptions — not guarantees. Each shows a
          potential estimated saving, computed by re-running your budget with one assumption
          changed.
        </p>
      </div>

      {recommendations.length === 0 ? (
        <InfoBox tone="success">
          No obvious optimization opportunities found — this looks like a lean configuration for
          your current assumptions.
        </InfoBox>
      ) : (
        <div className="space-y-4">
          {recommendations.map((rec) => (
            <div key={rec.id} className="rounded-lg border border-border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground">{rec.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{rec.rationale}</p>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div>
                  <div className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
                    Current
                  </div>
                  <div className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {format(rec.currentEstimateUsd, { maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div>
                  <div className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
                    Potential estimated saving
                  </div>
                  <div className="mt-1 text-sm font-semibold tabular-nums text-success-foreground">
                    −{format(rec.potentialSavingUsd, { maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div>
                  <div className="text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground">
                    Optimized estimate
                  </div>
                  <div className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {format(rec.optimizedEstimateUsd, { maximumFractionDigits: 0 })}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <InfoBox tone="info">
        These are rule-based suggestions, not a guarantee of savings — quality and latency
        trade-offs matter as much as cost. Test any change against your own prompts first.
      </InfoBox>
    </div>
  );
}

import type { PlannerState } from "@/lib/planner/types";
import { PlannerNumberField } from "@/components/planner/PlannerNumberField";
import { InfoBox } from "@/components/ui/InfoBox";

interface InfrastructureStepProps {
  state: PlannerState;
  onChange: (updater: (state: PlannerState) => PlannerState) => void;
}

export function InfrastructureStep({ state, onChange }: InfrastructureStepProps) {
  function setInfra(patch: Partial<PlannerState["infrastructure"]>) {
    onChange((prev) => ({ ...prev, infrastructure: { ...prev.infrastructure, ...patch } }));
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Infrastructure</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your own monthly estimate for each — infrastructure pricing varies too much by
          vendor and region for us to guess accurately for you.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {state.ragEnabled && (
          <>
            <PlannerNumberField
              id="infra-vector-db"
              label="Vector database ($/month)"
              value={state.infrastructure.vectorDbMonthlyEstimate}
              onChange={(v) => setInfra({ vectorDbMonthlyEstimate: v })}
              min={0}
              allowZero
            />
            <PlannerNumberField
              id="infra-storage"
              label="Storage ($/month)"
              value={state.infrastructure.storageMonthlyEstimate}
              onChange={(v) => setInfra({ storageMonthlyEstimate: v })}
              min={0}
              allowZero
            />
            <PlannerNumberField
              id="infra-caching"
              label="Caching ($/month)"
              value={state.infrastructure.cachingMonthlyEstimate}
              onChange={(v) => setInfra({ cachingMonthlyEstimate: v })}
              min={0}
              allowZero
            />
          </>
        )}
        <PlannerNumberField
          id="infra-hosting"
          label="Application hosting ($/month)"
          value={state.infrastructure.hostingMonthlyEstimate}
          onChange={(v) => setInfra({ hostingMonthlyEstimate: v })}
          min={0}
          allowZero
        />
        <PlannerNumberField
          id="infra-other"
          label="Other ($/month)"
          value={state.infrastructure.otherMonthlyEstimate}
          onChange={(v) => setInfra({ otherMonthlyEstimate: v })}
          min={0}
          allowZero
        />
      </div>

      <InfoBox tone="info">
        We don&apos;t pretend these are exact — the budget result shows a low–high range, since real
        infrastructure spend commonly lands anywhere from half your estimate to well above it
        depending on configuration.
      </InfoBox>
    </div>
  );
}

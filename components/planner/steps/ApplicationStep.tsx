import { APPLICATION_TYPES, applyApplicationTypeDefaults, getApplicationType } from "@/lib/planner/defaults";
import type { PlannerState, AppType } from "@/lib/planner/types";
import { PlannerIcon } from "@/components/planner/PlannerIcon";
import { Switch } from "@/components/ui/Switch";
import { cn } from "@/lib/utils/cn";

interface ApplicationStepProps {
  state: PlannerState;
  onChange: (updater: (state: PlannerState) => PlannerState) => void;
}

export function ApplicationStep({ state, onChange }: ApplicationStepProps) {
  const meta = getApplicationType(state.appType);

  function selectType(id: AppType) {
    onChange((prev) => ({ ...prev, ...applyApplicationTypeDefaults(id) }));
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">What are you building?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          This sets sensible defaults for the rest of the planner — you can change anything
          later.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {APPLICATION_TYPES.map((type) => {
          const selected = type.id === state.appType;
          return (
            <button
              key={type.id}
              type="button"
              onClick={() => selectType(type.id)}
              aria-pressed={selected}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                selected ? "border-accent bg-accent-soft" : "border-border bg-card hover:border-accent/40"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                  selected ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
                )}
              >
                <PlannerIcon id={type.id} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">{type.title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{type.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      {meta.ragOptional && (
        <Switch
          id="rag-toggle"
          checked={state.ragEnabled}
          onChange={(checked) => onChange((prev) => ({ ...prev, ragEnabled: checked }))}
          label="This application retrieves from my own documents (RAG)"
          helpText="Enable this if answers should be grounded in a specific document set rather than the model's general knowledge."
        />
      )}

      {!meta.ragOptional && (
        <p className="text-xs text-muted-foreground">
          {meta.ragDefault
            ? "RAG is enabled by default for this application type — you'll configure it in a later step."
            : "RAG isn't typically used for this application type, so that step is skipped."}
        </p>
      )}
    </div>
  );
}

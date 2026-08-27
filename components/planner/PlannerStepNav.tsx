import { cn } from "@/lib/utils/cn";

export interface WizardStep {
  id: string;
  label: string;
}

interface PlannerStepNavProps {
  steps: WizardStep[];
  currentStepId: string;
  onSelect: (id: string) => void;
}

export function PlannerStepNav({ steps, currentStepId, onSelect }: PlannerStepNavProps) {
  const currentIndex = Math.max(0, steps.findIndex((s) => s.id === currentStepId));

  return (
    <>
      {/* Desktop: vertical step list */}
      <nav aria-label="Planner steps" className="hidden lg:block">
        <ol className="space-y-1">
          {steps.map((step, index) => {
            const active = step.id === currentStepId;
            const done = index < currentIndex;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  onClick={() => onSelect(step.id)}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors",
                    active ? "bg-accent-soft text-foreground font-medium" : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[0.7rem]",
                      active
                        ? "bg-accent text-accent-foreground"
                        : done
                          ? "bg-success text-success-foreground"
                          : "bg-muted text-muted-foreground"
                    )}
                  >
                    {done ? "✓" : index + 1}
                  </span>
                  {step.label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Mobile: compact progress */}
      <div className="lg:hidden">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Step {currentIndex + 1} of {steps.length}
          </span>
          <span className="font-medium text-foreground">{steps[currentIndex]?.label}</span>
        </div>
        <div className="mt-2 flex gap-1.5">
          {steps.map((step, index) => (
            <button
              key={step.id}
              type="button"
              onClick={() => onSelect(step.id)}
              aria-label={`Go to ${step.label}`}
              aria-current={step.id === currentStepId ? "step" : undefined}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                index <= currentIndex ? "bg-accent" : "bg-muted"
              )}
            />
          ))}
        </div>
      </div>
    </>
  );
}

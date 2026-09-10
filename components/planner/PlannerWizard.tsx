"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PlannerStepNav, type WizardStep } from "./PlannerStepNav";
import { ApplicationStep } from "./steps/ApplicationStep";
import { UsageStep } from "./steps/UsageStep";
import { ModelStep } from "./steps/ModelStep";
import { RagStep } from "./steps/RagStep";
import { InfrastructureStep } from "./steps/InfrastructureStep";
import { BudgetStep } from "./steps/BudgetStep";
import { OptimizationStep } from "./steps/OptimizationStep";
import { getDefaultPlannerState } from "@/lib/planner/defaults";
import { calculatePlannerBudget } from "@/lib/planner/calculations";
import { generatePlannerRecommendations } from "@/lib/planner/recommendations";
import { findModelPricing } from "@/lib/pricing/models";
import type { PlannerState } from "@/lib/planner/types";
import {
  trackToolView,
  trackToolCalculation,
  trackPlannerStarted,
  trackPlannerStepCompleted,
  trackPlannerCompleted,
  trackModelSelected,
  trackOptimizationViewed,
} from "@/lib/analytics";

const STORAGE_KEY = "aibudget-planner-state";

const ALL_STEPS: WizardStep[] = [
  { id: "application", label: "Application" },
  { id: "usage", label: "Usage" },
  { id: "model", label: "Model" },
  { id: "rag", label: "RAG" },
  { id: "infrastructure", label: "Infrastructure" },
  { id: "budget", label: "Budget" },
  { id: "optimization", label: "Optimization" },
];

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

// Deliberately strict: a saved draft that doesn't match this shape exactly
// (corrupted, from a future schema version, or hand-edited in devtools) is
// discarded in favor of fresh defaults rather than partially trusted, since
// a shallow check could let non-finite values reach the calculation engine.
function isValidPlannerState(value: unknown): value is PlannerState {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (typeof v.appType !== "string") return false;

  const usage = v.usage as Record<string, unknown> | undefined;
  if (
    !usage ||
    !isFiniteNumber(usage.monthlyUsers) ||
    !isFiniteNumber(usage.requestsPerUserPerMonth) ||
    !isFiniteNumber(usage.avgInputTokens) ||
    !isFiniteNumber(usage.avgOutputTokens) ||
    !isFiniteNumber(usage.peakMultiplier)
  ) {
    return false;
  }

  const llmModel = v.llmModel as Record<string, unknown> | undefined;
  if (!llmModel || typeof llmModel.provider !== "string" || typeof llmModel.model !== "string") {
    return false;
  }

  const rag = v.rag as Record<string, unknown> | undefined;
  if (
    !rag ||
    !isFiniteNumber(rag.documents) ||
    !isFiniteNumber(rag.avgTokensPerDocument) ||
    !isFiniteNumber(rag.chunkSize) ||
    !isFiniteNumber(rag.chunkOverlap) ||
    !isFiniteNumber(rag.retrievedChunksPerQuery) ||
    !isFiniteNumber(rag.reindexesPerMonth) ||
    typeof rag.embeddingProvider !== "string" ||
    typeof rag.embeddingModel !== "string"
  ) {
    return false;
  }

  const infra = v.infrastructure as Record<string, unknown> | undefined;
  if (
    !infra ||
    !isFiniteNumber(infra.vectorDbMonthlyEstimate) ||
    !isFiniteNumber(infra.storageMonthlyEstimate) ||
    !isFiniteNumber(infra.cachingMonthlyEstimate) ||
    !isFiniteNumber(infra.hostingMonthlyEstimate) ||
    !isFiniteNumber(infra.otherMonthlyEstimate)
  ) {
    return false;
  }

  return true;
}

export function PlannerWizard() {
  const [state, setState] = useState<PlannerState>(() => getDefaultPlannerState());
  const [currentStepId, setCurrentStepId] = useState("application");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    trackToolView("planner");
    trackPlannerStarted();

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage on mount
        if (isValidPlannerState(parsed)) setState(parsed);
      }
    } catch {
      // Corrupt or unavailable storage — fall back to defaults silently.
    }
    setHydrated(true);
  }, []);

  // A model passed in via ?model=provider:model (e.g. from Model Comparison) wins
  // over any restored draft, once, on load. Read the query string directly
  // rather than via useSearchParams so this component doesn't force a
  // Suspense/dynamic-rendering boundary just for a one-time read on mount.
  useEffect(() => {
    if (!hydrated) return;
    const modelParam = new URLSearchParams(window.location.search).get("model");
    if (!modelParam) return;
    const [provider, model] = modelParam.split(":");
    if (findModelPricing(provider, model)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL on mount
      setState((prev) => ({ ...prev, llmModel: { provider, model } }));
    }
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be unavailable (private browsing) — draft just won't persist.
    }
  }, [state, hydrated]);

  const steps = useMemo(
    () => ALL_STEPS.filter((step) => step.id !== "rag" || state.ragEnabled),
    [state.ragEnabled]
  );

  // Derived, not stored: if RAG gets disabled while the RAG step is active,
  // fall back to the first step rather than pointing at a step that no
  // longer exists — no effect needed since this is computed during render.
  const safeCurrentStepId = steps.some((s) => s.id === currentStepId)
    ? currentStepId
    : (steps[0]?.id ?? "application");

  const result = useMemo(() => calculatePlannerBudget(state), [state]);
  const recommendations = useMemo(
    () => generatePlannerRecommendations(state, result),
    [state, result]
  );

  useEffect(() => {
    if (safeCurrentStepId === "budget") {
      trackToolCalculation("planner");
      trackPlannerCompleted();
    }
    if (safeCurrentStepId === "optimization") trackOptimizationViewed();
  }, [safeCurrentStepId]);

  // Report only genuine changes of model — not the initial value restored
  // from a draft or the URL, which the user did not just choose.
  const reportedModelRef = useRef<string | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    const id = `${state.llmModel.provider}:${state.llmModel.model}`;
    if (reportedModelRef.current === null) {
      reportedModelRef.current = id;
      return;
    }
    if (reportedModelRef.current !== id) {
      reportedModelRef.current = id;
      trackModelSelected(id);
    }
  }, [hydrated, state.llmModel]);

  const currentIndex = steps.findIndex((s) => s.id === safeCurrentStepId);

  function goTo(id: string) {
    setCurrentStepId(id);
  }

  function goNext() {
    if (currentIndex < steps.length - 1) {
      trackPlannerStepCompleted(safeCurrentStepId);
      setCurrentStepId(steps[currentIndex + 1].id);
    }
  }

  function goBack() {
    if (currentIndex > 0) setCurrentStepId(steps[currentIndex - 1].id);
  }

  function resetAll() {
    setState(getDefaultPlannerState());
    setCurrentStepId("application");
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore — nothing to clean up if storage is unavailable.
    }
  }

  function update(updater: (prev: PlannerState) => PlannerState) {
    setState(updater);
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr]">
      <aside>
        <PlannerStepNav steps={steps} currentStepId={safeCurrentStepId} onSelect={goTo} />
      </aside>

      <div>
        <Card>
          {safeCurrentStepId === "application" && <ApplicationStep state={state} onChange={update} />}
          {safeCurrentStepId === "usage" && <UsageStep state={state} onChange={update} />}
          {safeCurrentStepId === "model" && <ModelStep state={state} onChange={update} />}
          {safeCurrentStepId === "rag" && <RagStep state={state} onChange={update} />}
          {safeCurrentStepId === "infrastructure" && (
            <InfrastructureStep state={state} onChange={update} />
          )}
          {safeCurrentStepId === "budget" && (
            <BudgetStep state={state} result={result} onEditStep={goTo} />
          )}
          {safeCurrentStepId === "optimization" && (
            <OptimizationStep recommendations={recommendations} />
          )}

          <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
            <Button type="button" variant="ghost" onClick={resetAll}>
              Reset
            </Button>
            <div className="flex gap-3">
              <Button type="button" variant="secondary" onClick={goBack} disabled={currentIndex === 0}>
                Back
              </Button>
              {currentIndex < steps.length - 1 ? (
                <Button type="button" onClick={goNext}>
                  {safeCurrentStepId === "infrastructure" ? "Build My AI Budget" : "Next"}
                </Button>
              ) : (
                <Button type="button" disabled>
                  Done
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

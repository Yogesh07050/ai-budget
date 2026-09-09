"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Disclosure } from "@/components/ui/Disclosure";
import { formatNumber, formatUSD } from "@/lib/utils/format";
import { PlannerStepNav, type WizardStep } from "./PlannerStepNav";
import { PlannerLiveTotal } from "./PlannerLiveTotal";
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
  trackPlannerStep,
  trackPlannerCompleted,
} from "@/lib/analytics";

const STORAGE_KEY = "aibudget-planner-state";

/**
 * Three steps, not seven.
 *
 * Model, RAG, and infrastructure were mandatory stops on the way to a number,
 * even though most people accept the defaults for all three. They are now
 * collapsible panels on the result instead — the estimate arrives sooner, and
 * refining it is still one click away.
 */
const ALL_STEPS: WizardStep[] = [
  { id: "application", label: "Application" },
  { id: "usage", label: "Usage" },
  { id: "budget", label: "Your budget" },
];

type RefinePanel = "model" | "rag" | "infrastructure" | "optimization";

/** Maps a BudgetStep "Edit" link to the panel that owns that assumption. */
const PANEL_FOR_STEP: Record<string, RefinePanel | "usage"> = {
  usage: "usage",
  model: "model",
  rag: "rag",
  infrastructure: "infrastructure",
};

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
  const [openPanels, setOpenPanels] = useState<Set<RefinePanel>>(new Set());

  useEffect(() => {
    trackToolView("planner");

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

  // RAG is a refine panel now rather than a step, so no step needs filtering.
  const steps = ALL_STEPS;

  const modelSummary = useMemo(() => {
    const pricing = findModelPricing(state.llmModel.provider, state.llmModel.model);
    return pricing
      ? `${pricing.providerName} ${pricing.displayName}`
      : `${state.llmModel.provider}:${state.llmModel.model}`;
  }, [state.llmModel]);

  // Guards against a restored draft naming a step that no longer exists —
  // saved sessions from the seven-step wizard can still hold "model" or
  // "infrastructure". Computed during render, so no effect is needed.
  const safeCurrentStepId = steps.some((s) => s.id === currentStepId)
    ? currentStepId
    : (steps[0]?.id ?? "application");

  const result = useMemo(() => calculatePlannerBudget(state), [state]);
  const recommendations = useMemo(
    () => generatePlannerRecommendations(state, result),
    [state, result]
  );

  // Recording which step someone reaches shows exactly where the wizard
  // loses people — the single most useful thing to know about a funnel.
  useEffect(() => {
    trackPlannerStep(safeCurrentStepId);
    if (safeCurrentStepId === "budget") {
      trackToolCalculation("planner");
      trackPlannerCompleted();
    }
  }, [safeCurrentStepId]);

  const currentIndex = steps.findIndex((s) => s.id === safeCurrentStepId);

  function goTo(id: string) {
    setCurrentStepId(id);
  }

  function togglePanel(panel: RefinePanel, open: boolean) {
    setOpenPanels((prev) => {
      const next = new Set(prev);
      if (open) next.add(panel);
      else next.delete(panel);
      return next;
    });
  }

  /**
   * "Edit" links in the result send you to the assumption you clicked. Usage
   * lives on its own step; everything else is a panel on this page, so open
   * it and scroll it into view rather than navigating away.
   */
  function openRefinePanel(stepId: string) {
    const target = PANEL_FOR_STEP[stepId];
    if (!target) return;

    if (target === "usage") {
      setCurrentStepId("usage");
      return;
    }

    togglePanel(target, true);
    // The panel has to exist in the DOM before it can be scrolled to.
    requestAnimationFrame(() => {
      document.getElementById(`refine-${target}`)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  function goNext() {
    if (currentIndex < steps.length - 1) setCurrentStepId(steps[currentIndex + 1].id);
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
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        <PlannerStepNav steps={steps} currentStepId={safeCurrentStepId} onSelect={goTo} />

        {/* The budget step shows its own detailed result; a second copy there
            would just be noise. */}
        {safeCurrentStepId !== "budget" && <PlannerLiveTotal result={result} />}
      </aside>

      <div className="space-y-6">
        <Card>
          {safeCurrentStepId === "application" && <ApplicationStep state={state} onChange={update} />}
          {safeCurrentStepId === "usage" && <UsageStep state={state} onChange={update} />}
          {safeCurrentStepId === "budget" && (
            <BudgetStep state={state} result={result} onEditStep={openRefinePanel} />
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
                  {safeCurrentStepId === "usage" ? "Build My AI Budget" : "Next"}
                </Button>
              ) : (
                <Button type="button" disabled>
                  Done
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Model, RAG, and infrastructure used to be three mandatory steps
            standing between the user and their number. Most people accept the
            defaults, so they are now optional panels on the result instead —
            still one click away, no longer in the way. */}
        {safeCurrentStepId === "budget" && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Refine this estimate</h3>

            <Disclosure
              id="refine-model"
              title="Model"
              summary={modelSummary}
              open={openPanels.has("model")}
              onToggle={(next) => togglePanel("model", next)}
            >
              <ModelStep state={state} onChange={update} />
            </Disclosure>

            {state.ragEnabled && (
              <Disclosure
                id="refine-rag"
                title="RAG & retrieval"
                summary={`${formatNumber(state.rag.documents)} documents · ${state.rag.retrievedChunksPerQuery} chunks per query`}
                open={openPanels.has("rag")}
                onToggle={(next) => togglePanel("rag", next)}
              >
                <RagStep state={state} onChange={update} />
              </Disclosure>
            )}

            <Disclosure
              id="refine-infrastructure"
              title="Infrastructure"
              summary={`${formatUSD(result.infrastructureCostUsd)} / month across vector DB, storage, hosting`}
              open={openPanels.has("infrastructure")}
              onToggle={(next) => togglePanel("infrastructure", next)}
            >
              <InfrastructureStep state={state} onChange={update} />
            </Disclosure>

            <Disclosure
              id="refine-optimization"
              title="Ways to cut this bill"
              summary={
                recommendations.length > 0
                  ? `${recommendations.length} suggestion${recommendations.length === 1 ? "" : "s"} found`
                  : "No obvious savings at these settings"
              }
              open={openPanels.has("optimization")}
              onToggle={(next) => togglePanel("optimization", next)}
            >
              <OptimizationStep recommendations={recommendations} />
            </Disclosure>
          </section>
        )}
      </div>
    </div>
  );
}

import { describe, expect, it } from "vitest";
import { calculatePlannerBudget } from "@/lib/planner/calculations";
import { generatePlannerRecommendations } from "@/lib/planner/recommendations";
import { getDefaultPlannerState } from "@/lib/planner/defaults";
import { MODEL_PRICING } from "@/lib/pricing/models";
import type { PlannerState } from "@/lib/planner/types";

describe("generatePlannerRecommendations", () => {
  it("recommends reducing output length when output tokens dominate cost", () => {
    const state: PlannerState = {
      ...getDefaultPlannerState("chatbot"),
      usage: { ...getDefaultPlannerState("chatbot").usage, avgInputTokens: 50, avgOutputTokens: 2000 },
    };
    const result = calculatePlannerBudget(state);
    const recs = generatePlannerRecommendations(state, result);

    expect(recs.some((r) => r.id === "reduce-output-length")).toBe(true);
  });

  it("recommends a cheaper model when an expensive one is selected", () => {
    const state: PlannerState = {
      ...getDefaultPlannerState("chatbot"),
      llmModel: { provider: "anthropic", model: "claude-opus-5" },
    };
    const result = calculatePlannerBudget(state);
    const recs = generatePlannerRecommendations(state, result);

    expect(recs.some((r) => r.id === "compare-cheaper-model")).toBe(true);
  });

  it("recommends reducing retrieved chunks when RAG retrieves many", () => {
    const base = getDefaultPlannerState("rag-chatbot");
    const state: PlannerState = { ...base, rag: { ...base.rag, retrievedChunksPerQuery: 10 } };
    const result = calculatePlannerBudget(state);
    const recs = generatePlannerRecommendations(state, result);

    expect(recs.some((r) => r.id === "reduce-retrieved-chunks")).toBe(true);
  });

  it("does not recommend reducing chunks when RAG is disabled", () => {
    const state: PlannerState = { ...getDefaultPlannerState("chatbot"), ragEnabled: false };
    const result = calculatePlannerBudget(state);
    const recs = generatePlannerRecommendations(state, result);

    expect(recs.some((r) => r.id === "reduce-retrieved-chunks")).toBe(false);
  });

  it("every recommendation has a non-negative potential saving and consistent totals", () => {
    const state = getDefaultPlannerState("rag-chatbot");
    const result = calculatePlannerBudget(state);
    const recs = generatePlannerRecommendations(state, result);

    for (const rec of recs) {
      expect(rec.potentialSavingUsd).toBeGreaterThan(0);
      expect(rec.optimizedEstimateUsd).toBeCloseTo(rec.currentEstimateUsd - rec.potentialSavingUsd, 6);
      expect(Number.isFinite(rec.potentialSavingUsd)).toBe(true);
    }
  });

  it("recommends nothing extreme for a small, already-cheap, non-RAG workload", () => {
    // Pick the cheapest *verified* model dynamically rather than naming one.
    // The rule only ever suggests switching to a verified model, so whichever
    // that is must never be told to switch to something cheaper — that is the
    // invariant. Hard-coding a model here made the test assert a fact about
    // the price list instead, and it broke the moment a cheaper model was
    // verified.
    const cheapest = MODEL_PRICING.filter((m) => m.verified).sort(
      (a, b) =>
        a.inputPricePerMillionTokens + a.outputPricePerMillionTokens -
        (b.inputPricePerMillionTokens + b.outputPricePerMillionTokens)
    )[0];

    const state: PlannerState = {
      ...getDefaultPlannerState("classification"),
      llmModel: { provider: cheapest.provider, model: cheapest.model },
      ragEnabled: false,
    };
    const result = calculatePlannerBudget(state);
    const recs = generatePlannerRecommendations(state, result);

    expect(recs.some((r) => r.id === "reduce-retrieved-chunks")).toBe(false);
    expect(recs.some((r) => r.id === "compare-cheaper-model")).toBe(false);
  });

  it("does suggest a cheaper model when the selected one is not the cheapest", () => {
    const priciest = MODEL_PRICING.filter((m) => m.verified).sort(
      (a, b) =>
        b.inputPricePerMillionTokens + b.outputPricePerMillionTokens -
        (a.inputPricePerMillionTokens + a.outputPricePerMillionTokens)
    )[0];

    const state: PlannerState = {
      ...getDefaultPlannerState("chatbot"),
      llmModel: { provider: priciest.provider, model: priciest.model },
      ragEnabled: false,
    };
    const recs = generatePlannerRecommendations(state, calculatePlannerBudget(state));

    expect(recs.some((r) => r.id === "compare-cheaper-model")).toBe(true);
  });

  it("never suggests switching to a model whose rate is unverified", () => {
    // An unverified price must never drive a real decision.
    const state: PlannerState = {
      ...getDefaultPlannerState("chatbot"),
      ragEnabled: false,
    };
    const recs = generatePlannerRecommendations(state, calculatePlannerBudget(state));
    const suggestion = recs.find((r) => r.id === "compare-cheaper-model");

    if (suggestion) {
      const named = MODEL_PRICING.filter((m) => m.verified).some((m) =>
        suggestion.rationale.includes(m.displayName)
      );
      expect(named).toBe(true);
    }
  });
});

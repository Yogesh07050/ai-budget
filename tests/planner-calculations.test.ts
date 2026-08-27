import { describe, expect, it } from "vitest";
import { calculatePlannerBudget } from "@/lib/planner/calculations";
import { getDefaultPlannerState } from "@/lib/planner/defaults";
import type { PlannerState } from "@/lib/planner/types";

describe("calculatePlannerBudget", () => {
  it("produces a low <= expected <= high range", () => {
    const state = getDefaultPlannerState("rag-chatbot");
    const result = calculatePlannerBudget(state);

    expect(result.totalLowUsd).toBeLessThanOrEqual(result.totalExpectedUsd);
    expect(result.totalExpectedUsd).toBeLessThanOrEqual(result.totalHighUsd);
  });

  it("increases total cost as peak multiplier increases (high scenario)", () => {
    const state = getDefaultPlannerState("chatbot");
    const low = calculatePlannerBudget({ ...state, usage: { ...state.usage, peakMultiplier: 1 } });
    const high = calculatePlannerBudget({ ...state, usage: { ...state.usage, peakMultiplier: 3 } });

    expect(high.totalHighUsd).toBeGreaterThan(low.totalHighUsd);
    // The "expected" scenario should not move with peak multiplier.
    expect(high.totalExpectedUsd).toBeCloseTo(low.totalExpectedUsd);
  });

  it("excludes RAG/embedding cost when RAG is disabled", () => {
    const state: PlannerState = { ...getDefaultPlannerState("chatbot"), ragEnabled: false };
    const result = calculatePlannerBudget(state);

    expect(result.embeddingCostUsd).toBe(0);
    expect(result.embeddingVolumeTokens).toBe(0);
  });

  it("includes embedding cost when RAG is enabled", () => {
    const state = getDefaultPlannerState("rag-chatbot");
    const result = calculatePlannerBudget(state);

    expect(result.embeddingCostUsd).toBeGreaterThan(0);
  });

  it("never produces NaN or Infinity in any numeric field", () => {
    const state = getDefaultPlannerState("classification");
    const result = calculatePlannerBudget(state);

    for (const [key, value] of Object.entries(result)) {
      if (typeof value === "number") {
        expect(Number.isFinite(value), `${key} should be finite`).toBe(true);
      }
    }
  });

  it("handles zero monthly users without dividing by zero", () => {
    const state = getDefaultPlannerState("chatbot");
    const result = calculatePlannerBudget({
      ...state,
      usage: { ...state.usage, monthlyUsers: 0 },
    });

    expect(result.costPerUserUsd).toBe(0);
    expect(result.costPerRequestUsd).toBe(0);
    expect(Number.isFinite(result.costPerUserUsd)).toBe(true);
  });
});

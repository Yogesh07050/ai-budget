import { describe, expect, it } from "vitest";
import { calculateAgentCost } from "@/lib/calculations/agent";
import type { ModelPricing } from "@/lib/types";

const pricing: ModelPricing = {
  provider: "test",
  providerName: "Test",
  model: "test-model",
  displayName: "Test Model",
  inputPricePerMillionTokens: 10,
  outputPricePerMillionTokens: 30,
  cachedInputPricePerMillionTokens: 1,
  contextWindowTokens: 200_000,
  currency: "USD",
  lastUpdated: "2026-01-01",
  source: "https://example.com",
  verified: true,
  tier: "balanced",
  modalities: ["text"],
};

function input(overrides: Partial<Parameters<typeof calculateAgentCost>[0]> = {}) {
  return {
    systemPromptTokens: 1000,
    initialRequestTokens: 200,
    outputTokensPerStep: 300,
    toolResultTokens: 500,
    toolCallsPerStep: 1,
    stepsPerRun: 10,
    runsPerMonth: 100,
    pricing,
    ...overrides,
  };
}

describe("calculateAgentCost", () => {
  it("re-sends the whole conversation on every step", () => {
    // With one step, input is exactly the opening context.
    const one = calculateAgentCost(input({ stepsPerRun: 1 }));
    expect(one.totalInputTokensPerRun).toBe(1200);
  });

  it("grows input superlinearly with step count", () => {
    const five = calculateAgentCost(input({ stepsPerRun: 5 }));
    const ten = calculateAgentCost(input({ stepsPerRun: 10 }));

    // Doubling the steps must more than double the input tokens, because each
    // step carries everything before it.
    expect(ten.totalInputTokensPerRun).toBeGreaterThan(five.totalInputTokensPerRun * 2);
  });

  it("reports how much worse the real cost is than a flat estimate", () => {
    const result = calculateAgentCost(input({ stepsPerRun: 20 }));
    expect(result.quadraticMultiplier).toBeGreaterThan(1);
    expect(result.costPerRunUsd).toBeGreaterThan(result.naiveEstimatePerRunUsd);
  });

  it("charges output tokens once per step", () => {
    const result = calculateAgentCost(input({ stepsPerRun: 7, outputTokensPerStep: 300 }));
    expect(result.totalOutputTokensPerRun).toBe(7 * 300);
  });

  it("reduces cost as the cache hit rate rises", () => {
    const cold = calculateAgentCost(input({ cacheHitRate: 0 }));
    const warm = calculateAgentCost(input({ cacheHitRate: 1 }));

    expect(warm.costPerRunUsd).toBeLessThan(cold.costPerRunUsd);
    expect(cold.cacheSavingUsd).toBe(0);
    expect(warm.cacheSavingUsd).toBeGreaterThan(0);
  });

  it("scales the monthly total linearly with run count", () => {
    const hundred = calculateAgentCost(input({ runsPerMonth: 100 }));
    const thousand = calculateAgentCost(input({ runsPerMonth: 1000 }));
    expect(thousand.monthlyCostUsd).toBeCloseTo(hundred.monthlyCostUsd * 10, 6);
  });

  it("treats tool results as context growth", () => {
    const withoutTools = calculateAgentCost(input({ toolCallsPerStep: 0 }));
    const withTools = calculateAgentCost(input({ toolCallsPerStep: 3 }));
    expect(withTools.totalInputTokensPerRun).toBeGreaterThan(withoutTools.totalInputTokensPerRun);
  });

  it("clamps a zero step count to one step rather than dividing by zero", () => {
    const result = calculateAgentCost(input({ stepsPerRun: 0 }));
    expect(Number.isFinite(result.costPerRunUsd)).toBe(true);
    expect(result.steps).toHaveLength(1);
  });
});

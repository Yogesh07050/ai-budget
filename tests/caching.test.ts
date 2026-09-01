import { describe, expect, it } from "vitest";
import { calculateCachingSavings, calculateBatchSavings } from "@/lib/calculations/caching";
import type { ModelPricing } from "@/lib/types";

const anthropicLike: ModelPricing = {
  provider: "anthropic",
  providerName: "Anthropic",
  model: "test",
  displayName: "Test",
  inputPricePerMillionTokens: 10,
  outputPricePerMillionTokens: 50,
  cachedInputPricePerMillionTokens: 1,
  batchDiscount: 0.5,
  contextWindowTokens: 200_000,
  currency: "USD",
  lastUpdated: "2026-01-01",
  source: "https://example.com",
  verified: true,
  tier: "balanced",
  modalities: ["text"],
};

const noCaching: ModelPricing = { ...anthropicLike, cachedInputPricePerMillionTokens: undefined };

function input(overrides: Partial<Parameters<typeof calculateCachingSavings>[0]> = {}) {
  return {
    cacheablePrefixTokens: 10_000,
    variableInputTokens: 500,
    outputTokens: 300,
    requestsPerMonth: 100_000,
    cacheHitRate: 0.9,
    pricing: anthropicLike,
    ...overrides,
  };
}

describe("calculateCachingSavings", () => {
  it("saves money at a high hit rate", () => {
    const result = calculateCachingSavings(input());
    expect(result.monthlySavingUsd).toBeGreaterThan(0);
    expect(result.cachedMonthlyUsd).toBeLessThan(result.baselineMonthlyUsd);
  });

  it("loses money at a zero hit rate, because every miss pays the write premium", () => {
    const result = calculateCachingSavings(input({ cacheHitRate: 0 }));
    expect(result.monthlySavingUsd).toBeLessThan(0);
  });

  it("computes a break-even hit rate that separates the two regimes", () => {
    const result = calculateCachingSavings(input());
    expect(result.breakEvenHitRate).toBeGreaterThan(0);
    expect(result.breakEvenHitRate).toBeLessThan(1);

    const below = calculateCachingSavings(
      input({ cacheHitRate: Math.max(result.breakEvenHitRate - 0.05, 0) })
    );
    const above = calculateCachingSavings(
      input({ cacheHitRate: Math.min(result.breakEvenHitRate + 0.05, 1) })
    );

    expect(below.monthlySavingUsd).toBeLessThan(0);
    expect(above.monthlySavingUsd).toBeGreaterThan(0);
  });

  it("saves more as the cacheable prefix grows", () => {
    const small = calculateCachingSavings(input({ cacheablePrefixTokens: 2000 }));
    const large = calculateCachingSavings(input({ cacheablePrefixTokens: 50_000 }));
    expect(large.monthlySavingUsd).toBeGreaterThan(small.monthlySavingUsd);
  });

  it("reports no saving and warns when the model has no cached rate", () => {
    const result = calculateCachingSavings(input({ pricing: noCaching }));
    expect(result.supportsCaching).toBe(false);
    expect(result.monthlySavingUsd).toBeCloseTo(0, 6);
    expect(result.warnings.join(" ")).toMatch(/no cached-input rate/i);
  });

  it("warns when the prefix is below the provider minimum", () => {
    const result = calculateCachingSavings(input({ cacheablePrefixTokens: 200 }));
    expect(result.warnings.join(" ")).toMatch(/minimum cacheable prefix/i);
  });
});

describe("calculateBatchSavings", () => {
  const batchInput = {
    inputTokens: 2000,
    outputTokens: 500,
    requestsPerMonth: 100_000,
    batchableFraction: 0.5,
    pricing: anthropicLike,
  };

  it("applies the discount only to the batchable share", () => {
    const result = calculateBatchSavings(batchInput);
    // Half the traffic at 50% off = 25% off the total.
    expect(result.savingPercentage).toBeCloseTo(25, 4);
  });

  it("saves nothing when nothing can be batched", () => {
    const result = calculateBatchSavings({ ...batchInput, batchableFraction: 0 });
    expect(result.monthlySavingUsd).toBeCloseTo(0, 6);
  });

  it("applies the full discount when everything can be batched", () => {
    const result = calculateBatchSavings({ ...batchInput, batchableFraction: 1 });
    expect(result.savingPercentage).toBeCloseTo(50, 4);
  });

  it("reports no discount for a model without batch pricing", () => {
    const result = calculateBatchSavings({
      ...batchInput,
      pricing: { ...anthropicLike, batchDiscount: undefined },
    });
    expect(result.supportsBatch).toBe(false);
    expect(result.monthlySavingUsd).toBeCloseTo(0, 6);
  });
});

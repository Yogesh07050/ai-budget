import { describe, expect, it } from "vitest";
import { calculateLlmCost } from "@/lib/calculations/llm-cost";

const pricing = { inputPricePerMillionTokens: 2, outputPricePerMillionTokens: 10 };

describe("calculateLlmCost", () => {
  it("computes input, output, and total cost", () => {
    const result = calculateLlmCost({
      inputTokens: 1_000_000,
      outputTokens: 1_000_000,
      requests: 1,
      pricing,
    });
    expect(result.inputCost).toBeCloseTo(2);
    expect(result.outputCost).toBeCloseTo(10);
    expect(result.totalCost).toBeCloseTo(12);
  });

  it("scales linearly with request count", () => {
    const result = calculateLlmCost({
      inputTokens: 1000,
      outputTokens: 1000,
      requests: 100,
      pricing,
    });
    const single = calculateLlmCost({ inputTokens: 1000, outputTokens: 1000, requests: 1, pricing });
    expect(result.totalCost).toBeCloseTo(single.totalCost * 100);
  });

  it("derives cost per request, per 1K, and per 1M requests", () => {
    const result = calculateLlmCost({
      inputTokens: 500,
      outputTokens: 500,
      requests: 10,
      pricing,
    });
    expect(result.costPer1KRequests).toBeCloseTo(result.costPerRequest * 1_000);
    expect(result.costPer1MRequests).toBeCloseTo(result.costPerRequest * 1_000_000);
  });

  it("returns zero cost per request when there are zero requests", () => {
    const result = calculateLlmCost({ inputTokens: 500, outputTokens: 500, requests: 0, pricing });
    expect(result.totalCost).toBe(0);
    expect(result.costPerRequest).toBe(0);
  });
});

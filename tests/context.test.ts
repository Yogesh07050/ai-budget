import { describe, expect, it } from "vitest";
import { calculateContextUsage } from "@/lib/calculations/context";

const base = {
  systemPromptTokens: 100,
  userPromptTokens: 100,
  conversationTokens: 100,
  retrievedContextTokens: 100,
  toolTokens: 100,
};

describe("calculateContextUsage", () => {
  it("sums all token categories", () => {
    const result = calculateContextUsage({ ...base, contextLimit: 1000 });
    expect(result.totalTokens).toBe(500);
    expect(result.usagePercentage).toBeCloseTo(50);
    expect(result.status).toBe("ok");
  });

  it("flags high usage at or above 80%", () => {
    const result = calculateContextUsage({ ...base, contextLimit: 625 });
    expect(result.usagePercentage).toBeCloseTo(80);
    expect(result.status).toBe("high");
  });

  it("flags usage over the context limit", () => {
    const result = calculateContextUsage({ ...base, contextLimit: 400 });
    expect(result.status).toBe("over");
    expect(result.remainingTokens).toBe(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("rejects a zero or negative context limit", () => {
    const result = calculateContextUsage({ ...base, contextLimit: 0 });
    expect(result.status).toBe("over");
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("ignores negative token inputs instead of subtracting them", () => {
    const result = calculateContextUsage({ ...base, toolTokens: -1000, contextLimit: 1000 });
    expect(result.totalTokens).toBe(400);
  });
});

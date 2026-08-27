import { describe, expect, it } from "vitest";
import { calculateConfusionMetrics } from "@/lib/calculations/classification";

describe("calculateConfusionMetrics", () => {
  it("computes standard metrics correctly", () => {
    // TP=50, TN=40, FP=5, FN=5
    const result = calculateConfusionMetrics({
      truePositive: 50,
      trueNegative: 40,
      falsePositive: 5,
      falseNegative: 5,
    });
    expect(result.accuracy).toBeCloseTo(90 / 100);
    expect(result.precision).toBeCloseTo(50 / 55);
    expect(result.recall).toBeCloseTo(50 / 55);
    expect(result.f1Score).toBeCloseTo(50 / 55);
    expect(result.specificity).toBeCloseTo(40 / 45);
  });

  it("returns null precision when TP + FP is zero", () => {
    const result = calculateConfusionMetrics({
      truePositive: 0,
      trueNegative: 10,
      falsePositive: 0,
      falseNegative: 5,
    });
    expect(result.precision).toBeNull();
    expect(result.f1Score).toBeNull();
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("returns null recall when TP + FN is zero", () => {
    const result = calculateConfusionMetrics({
      truePositive: 0,
      trueNegative: 10,
      falsePositive: 5,
      falseNegative: 0,
    });
    expect(result.recall).toBeNull();
  });

  it("returns all nulls and a warning when every count is zero", () => {
    const result = calculateConfusionMetrics({
      truePositive: 0,
      trueNegative: 0,
      falsePositive: 0,
      falseNegative: 0,
    });
    expect(result.accuracy).toBeNull();
    expect(result.warnings).toContain("All values are zero — no metrics can be computed.");
  });

  it("never returns NaN or Infinity", () => {
    const result = calculateConfusionMetrics({
      truePositive: 0,
      trueNegative: 0,
      falsePositive: 0,
      falseNegative: 0,
    });
    for (const value of Object.values(result)) {
      if (typeof value === "number") {
        expect(Number.isFinite(value)).toBe(true);
      }
    }
  });
});

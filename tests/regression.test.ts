import { describe, expect, it } from "vitest";
import { calculateRegressionMetrics } from "@/lib/calculations/regression";

describe("calculateRegressionMetrics", () => {
  it("computes MAE, MSE, and RMSE for simple pairs", () => {
    const result = calculateRegressionMetrics([
      { actual: 10, predicted: 8 },
      { actual: 20, predicted: 22 },
    ]);
    expect(result.mae).toBeCloseTo(2);
    expect(result.mse).toBeCloseTo(4);
    expect(result.rmse).toBeCloseTo(2);
  });

  it("computes a perfect R² for perfect predictions", () => {
    const result = calculateRegressionMetrics([
      { actual: 10, predicted: 10 },
      { actual: 20, predicted: 20 },
      { actual: 30, predicted: 30 },
    ]);
    expect(result.rSquared).toBeCloseTo(1);
    expect(result.mae).toBe(0);
  });

  it("returns null R² when all actual values are identical", () => {
    const result = calculateRegressionMetrics([
      { actual: 5, predicted: 4 },
      { actual: 5, predicted: 6 },
    ]);
    expect(result.rSquared).toBeNull();
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("returns null MAPE when any actual value is zero", () => {
    const result = calculateRegressionMetrics([
      { actual: 0, predicted: 5 },
      { actual: 10, predicted: 9 },
    ]);
    expect(result.mape).toBeNull();
    expect(result.warnings.some((w) => w.includes("MAPE"))).toBe(true);
  });

  it("computes MAPE when no actual value is zero", () => {
    const result = calculateRegressionMetrics([
      { actual: 100, predicted: 90 },
      { actual: 200, predicted: 220 },
    ]);
    expect(result.mape).toBeCloseTo(10);
  });

  it("handles an empty dataset without throwing", () => {
    const result = calculateRegressionMetrics([]);
    expect(result.count).toBe(0);
    expect(result.mae).toBeNull();
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});

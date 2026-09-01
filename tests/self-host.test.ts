import { describe, expect, it } from "vitest";
import { calculateSelfHostBreakEven, selfHostCurve } from "@/lib/calculations/self-host";

function input(overrides: Partial<Parameters<typeof calculateSelfHostBreakEven>[0]> = {}) {
  return {
    monthlyTokens: 100_000_000,
    apiPricePerMillionTokens: 10,
    gpuHourlyUsd: 2,
    hoursPerMonth: 730,
    tokensPerSecond: 1000,
    monthlyOpsCostUsd: 500,
    ...overrides,
  };
}

describe("calculateSelfHostBreakEven", () => {
  it("prices the API linearly in token volume", () => {
    const result = calculateSelfHostBreakEven(input({ monthlyTokens: 1_000_000 }));
    expect(result.apiMonthlyCost).toBeCloseTo(10);
  });

  it("treats self-hosting as a fixed monthly cost", () => {
    const low = calculateSelfHostBreakEven(input({ monthlyTokens: 1_000_000 }));
    const high = calculateSelfHostBreakEven(input({ monthlyTokens: 900_000_000 }));
    expect(low.selfHostMonthlyCost).toBeCloseTo(high.selfHostMonthlyCost);
  });

  it("includes both GPU and ops cost in the self-hosted total", () => {
    const result = calculateSelfHostBreakEven(input());
    expect(result.selfHostMonthlyCost).toBeCloseTo(2 * 730 + 500);
  });

  it("finds the volume where the two options cost the same", () => {
    const result = calculateSelfHostBreakEven(input());
    expect(result.breakEvenTokens).not.toBeNull();

    // At exactly the break-even volume the API bill equals the fixed cost.
    const atBreakEven = calculateSelfHostBreakEven(
      input({ monthlyTokens: result.breakEvenTokens! })
    );
    expect(atBreakEven.apiMonthlyCost).toBeCloseTo(atBreakEven.selfHostMonthlyCost, 4);
  });

  it("recommends the API when volume is far below break-even", () => {
    const result = calculateSelfHostBreakEven(input({ monthlyTokens: 1_000_000 }));
    expect(result.recommendation).toBe("api");
  });

  it("recommends self-hosting when volume is far above break-even", () => {
    const result = calculateSelfHostBreakEven(input({ monthlyTokens: 10_000_000_000 }));
    expect(result.recommendation).toBe("self-host");
  });

  it("refuses to call a near-tie, since inputs are estimates", () => {
    const base = calculateSelfHostBreakEven(input());
    const atTie = calculateSelfHostBreakEven(input({ monthlyTokens: base.breakEvenTokens! }));
    expect(atTie.recommendation).toBe("close");
  });

  it("warns when demand exceeds what the deployment can serve", () => {
    const result = calculateSelfHostBreakEven(
      input({ monthlyTokens: 1e12, tokensPerSecond: 10 })
    );
    expect(result.warnings.join(" ")).toMatch(/exceeds what this deployment can serve/i);
  });

  it("warns when ops cost is left at zero", () => {
    const result = calculateSelfHostBreakEven(input({ monthlyOpsCostUsd: 0 }));
    expect(result.warnings.join(" ")).toMatch(/Ops cost is set to zero/i);
  });

  it("produces a flat self-host series and a rising API series", () => {
    const curve = selfHostCurve(input(), 5);
    expect(curve.labels).toHaveLength(6);
    expect(new Set(curve.selfHostSeries).size).toBe(1);
    expect(curve.apiSeries[5]).toBeGreaterThan(curve.apiSeries[0]);
  });
});

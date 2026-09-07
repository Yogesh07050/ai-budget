import { describe, expect, it } from "vitest";
import { parseUsageCsv, analyseUsage, matchModel } from "@/lib/calculations/invoice";

const OPENAI_EXPORT = `date,model,n_context_tokens_total,n_generated_tokens_total,n_requests
2026-08-01,gpt-4o,1000000,200000,1000
2026-08-02,gpt-4o,2000000,400000,2000`;

describe("parseUsageCsv", () => {
  it("parses an OpenAI-style export", () => {
    const result = parseUsageCsv(OPENAI_EXPORT);
    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]).toEqual({
      date: "2026-08-01",
      model: "gpt-4o",
      inputTokens: 1_000_000,
      outputTokens: 200_000,
      requests: 1000,
    });
  });

  it("accepts alternative header spellings", () => {
    const result = parseUsageCsv(
      `Date,Model,Input Tokens,Output Tokens,Requests\n2026-08-01,gpt-4o,500,100,5`
    );
    expect(result.errors).toEqual([]);
    expect(result.rows[0].inputTokens).toBe(500);
    expect(result.rows[0].outputTokens).toBe(100);
  });

  it("accepts prompt/completion naming", () => {
    const result = parseUsageCsv(
      `model,prompt_tokens,completion_tokens\ngpt-4o-mini,900,300`
    );
    expect(result.errors).toEqual([]);
    expect(result.rows[0].inputTokens).toBe(900);
    expect(result.rows[0].outputTokens).toBe(300);
  });

  it("handles quoted fields containing commas", () => {
    const result = parseUsageCsv(
      `model,note,input_tokens,output_tokens\n"gpt-4o","batch, nightly",100,50`
    );
    expect(result.errors).toEqual([]);
    expect(result.rows[0].model).toBe("gpt-4o");
    expect(result.rows[0].inputTokens).toBe(100);
  });

  it("reports unmapped columns rather than silently dropping them", () => {
    const result = parseUsageCsv(
      `model,input_tokens,output_tokens,project,org\ngpt-4o,100,50,alpha,acme`
    );
    expect(result.ignoredColumns).toEqual(["project", "org"]);
  });

  it("errors clearly when no token columns exist", () => {
    const result = parseUsageCsv(`date,model,cost\n2026-08-01,gpt-4o,12.50`);
    expect(result.rows).toHaveLength(0);
    expect(result.errors[0]).toMatch(/Could not find token columns/i);
  });

  it("errors on an empty or header-only input", () => {
    expect(parseUsageCsv("").errors[0]).toMatch(/No data/i);
    expect(parseUsageCsv("model,input_tokens,output_tokens").errors[0]).toMatch(/header/i);
  });

  it("warns when there is no model column", () => {
    const result = parseUsageCsv(`input_tokens,output_tokens\n100,50`);
    expect(result.rows[0].model).toBe("unknown");
    expect(result.warnings.join(" ")).toMatch(/No model column/i);
  });

  it("defaults request count to 1 when absent", () => {
    const result = parseUsageCsv(`model,input_tokens,output_tokens\ngpt-4o,100,50`);
    expect(result.rows[0].requests).toBe(1);
  });

  it("clamps negative token values to zero", () => {
    const result = parseUsageCsv(`model,input_tokens,output_tokens\ngpt-4o,-500,50`);
    expect(result.rows[0].inputTokens).toBe(0);
  });
});

describe("matchModel", () => {
  it("matches an exact model id", () => {
    expect(matchModel("gpt-4o")?.model).toBe("gpt-4o");
  });

  it("matches a dated snapshot id by prefix", () => {
    expect(matchModel("gpt-4o-2024-08-06")?.model).toBe("gpt-4o");
  });

  it("prefers the longest matching prefix", () => {
    // "gpt-4o-mini-2024" must not resolve to the pricier "gpt-4o".
    expect(matchModel("gpt-4o-mini-2024-07-18")?.model).toBe("gpt-4o-mini");
  });

  it("returns null for an unknown model", () => {
    expect(matchModel("ft:some-custom-model:acme")).toBeNull();
    expect(matchModel("unknown")).toBeNull();
  });
});

describe("analyseUsage", () => {
  const rows = parseUsageCsv(OPENAI_EXPORT).rows;

  it("prices rows against the pricing database", () => {
    const analysis = analyseUsage(rows);
    // gpt-4o at $2.50 input / $10 output per 1M:
    // (3M × 2.5 + 0.6M × 10) / 1M = 7.5 + 6 = 13.5
    expect(analysis.totalCostUsd).toBeCloseTo(13.5, 4);
  });

  it("totals tokens and requests", () => {
    const analysis = analyseUsage(rows);
    expect(analysis.totalInputTokens).toBe(3_000_000);
    expect(analysis.totalOutputTokens).toBe(600_000);
    expect(analysis.totalRequests).toBe(3000);
  });

  it("derives cost per request", () => {
    const analysis = analyseUsage(rows);
    expect(analysis.costPerRequestUsd).toBeCloseTo(13.5 / 3000, 8);
  });

  it("projects a monthly figure from the days covered", () => {
    const analysis = analyseUsage(rows);
    expect(analysis.daysCovered).toBe(2);
    expect(analysis.projectedMonthlyUsd).toBeCloseTo((13.5 / 2) * 30, 4);
  });

  it("groups spend by model with shares summing to 100", () => {
    const mixed = parseUsageCsv(
      `model,input_tokens,output_tokens\ngpt-4o,1000000,100000\ngpt-4o-mini,1000000,100000`
    ).rows;
    const analysis = analyseUsage(mixed);
    expect(analysis.byModel).toHaveLength(2);
    const totalShare = analysis.byModel.reduce((s, m) => s + m.sharePercentage, 0);
    expect(totalShare).toBeCloseTo(100, 4);
    // Sorted most expensive first.
    expect(analysis.byModel[0].model).toBe("gpt-4o");
  });

  it("flags models it could not price, so the total is not silently low", () => {
    const unknown = parseUsageCsv(
      `model,input_tokens,output_tokens\nft:acme-custom,1000000,100000`
    ).rows;
    const analysis = analyseUsage(unknown);
    expect(analysis.unmatchedModels).toContain("ft:acme-custom");
    expect(analysis.warnings.join(" ")).toMatch(/could not be matched/i);
  });

  it("suggests caching for input-heavy workloads", () => {
    const inputHeavy = parseUsageCsv(
      `model,input_tokens,output_tokens\ngpt-4o,50000000,1000000`
    ).rows;
    const analysis = analyseUsage(inputHeavy);
    expect(analysis.inputOutputRatio).toBeGreaterThan(3);
    expect(analysis.opportunities.some((o) => o.id === "prompt-caching")).toBe(true);
  });

  it("suggests capping output for generation-heavy workloads", () => {
    const outputHeavy = parseUsageCsv(
      `model,input_tokens,output_tokens\ngpt-4o,1000000,20000000`
    ).rows;
    const analysis = analyseUsage(outputHeavy);
    expect(analysis.inputOutputRatio).toBeLessThan(1);
    expect(analysis.opportunities.some((o) => o.id === "cap-output")).toBe(true);
  });

  it("never proposes a negative saving", () => {
    const analysis = analyseUsage(parseUsageCsv(OPENAI_EXPORT).rows);
    for (const op of analysis.opportunities) {
      expect(op.monthlySavingUsd).toBeGreaterThan(0);
      expect(Number.isFinite(op.monthlySavingUsd)).toBe(true);
    }
  });

  it("handles an empty row set without dividing by zero", () => {
    const analysis = analyseUsage([]);
    expect(analysis.totalCostUsd).toBe(0);
    expect(analysis.costPerRequestUsd).toBe(0);
    expect(Number.isFinite(analysis.projectedMonthlyUsd)).toBe(true);
  });
});

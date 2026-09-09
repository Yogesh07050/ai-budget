import { describe, expect, it } from "vitest";
import { calculateRagCost } from "@/lib/calculations/rag-cost";
import { MODEL_PRICING, EMBEDDING_MODEL_PRICING } from "@/lib/pricing/models";

const llmPricing = MODEL_PRICING.find((m) => m.model === "gpt-4o-mini")!;
const embeddingPricing = EMBEDDING_MODEL_PRICING.find(
  (e) => e.model === "text-embedding-3-small"
)!;

function input(overrides: Partial<Parameters<typeof calculateRagCost>[0]> = {}) {
  return {
    documents: 10_000,
    avgTokensPerDocument: 1200,
    chunkSize: 512,
    chunkOverlap: 64,
    reindexesPerMonth: 1,
    embeddingPricing,
    retrievedChunksPerQuery: 4,
    queriesPerMonth: 100_000,
    promptOverheadTokens: 400,
    outputTokensPerQuery: 400,
    llmPricing,
    vectorDbId: "pgvector",
    ...overrides,
  };
}

describe("calculateRagCost", () => {
  it("derives chunk count from corpus size, chunk size, and overlap", () => {
    const result = calculateRagCost(input());
    // 10,000 × 1,200 = 12M tokens; effective step is 512 − 64 = 448.
    expect(result.chunks).toBeCloseTo(12_000_000 / 448, -1);
  });

  it("carries retrieved chunks into every prompt", () => {
    const result = calculateRagCost(input({ retrievedChunksPerQuery: 4, chunkSize: 512 }));
    expect(result.retrievedTokensPerQuery).toBe(4 * 512);
    expect(result.inputTokensPerQuery).toBe(4 * 512 + 400);
  });

  it("sums the three cost components into the total", () => {
    const r = calculateRagCost(input());
    expect(r.totalMonthlyUsd).toBeCloseTo(
      r.indexingCostUsd + r.storageCostUsd + r.queryCostUsd,
      6
    );
  });

  it("scales query cost linearly with traffic while fixed costs stay put", () => {
    const low = calculateRagCost(input({ queriesPerMonth: 100_000 }));
    const high = calculateRagCost(input({ queriesPerMonth: 200_000 }));

    expect(high.queryCostUsd).toBeCloseTo(low.queryCostUsd * 2, 6);
    expect(high.indexingCostUsd).toBeCloseTo(low.indexingCostUsd, 6);
  });

  it("makes corpus size affect indexing but not per-query cost", () => {
    const small = calculateRagCost(input({ documents: 10_000 }));
    const large = calculateRagCost(input({ documents: 100_000 }));

    expect(large.indexingCostUsd).toBeGreaterThan(small.indexingCostUsd);
    expect(large.costPerQueryUsd).toBeCloseTo(small.costPerQueryUsd, 8);
  });

  it("treats retrieved chunks as the dominant per-query lever", () => {
    const four = calculateRagCost(input({ retrievedChunksPerQuery: 4 }));
    const eight = calculateRagCost(input({ retrievedChunksPerQuery: 8 }));

    // Doubling retrieval roughly doubles the retrieved token portion, so the
    // query cost rises substantially even though nothing else changed.
    expect(eight.queryCostUsd).toBeGreaterThan(four.queryCostUsd * 1.5);
  });

  it("charges more to index when overlap rises", () => {
    const none = calculateRagCost(input({ chunkOverlap: 0 }));
    const heavy = calculateRagCost(input({ chunkOverlap: 256 }));

    expect(heavy.indexingCostUsd).toBeGreaterThan(none.indexingCostUsd);
    // Overlap is an index-time cost only.
    expect(heavy.costPerQueryUsd).toBeCloseTo(none.costPerQueryUsd, 8);
  });

  it("excludes storage when no vector database is selected", () => {
    const result = calculateRagCost(input({ vectorDbId: null }));
    expect(result.storageCostUsd).toBe(0);
  });

  it("warns when queries dominate the bill", () => {
    const result = calculateRagCost(input({ queriesPerMonth: 5_000_000 }));
    expect(result.querySharePercentage).toBeGreaterThan(80);
    expect(result.warnings.join(" ")).toMatch(/over 80%/i);
  });

  it("warns when retrieving a lot of chunks", () => {
    const result = calculateRagCost(input({ retrievedChunksPerQuery: 10 }));
    expect(result.warnings.join(" ")).toMatch(/better ranking/i);
  });

  it("explains that a zero re-index rate makes indexing a one-off", () => {
    const result = calculateRagCost(input({ reindexesPerMonth: 0 }));
    expect(result.warnings.join(" ")).toMatch(/one-off/i);
  });

  it("handles an empty corpus and zero traffic without dividing by zero", () => {
    const result = calculateRagCost(input({ documents: 0, queriesPerMonth: 0 }));
    expect(Number.isFinite(result.totalMonthlyUsd)).toBe(true);
    expect(result.costPerQueryUsd).toBe(0);
    expect(result.querySharePercentage).toBeGreaterThanOrEqual(0);
  });

  it("never emits the same warning twice", () => {
    const result = calculateRagCost(input({ retrievedChunksPerQuery: 12, queriesPerMonth: 9_000_000 }));
    expect(new Set(result.warnings).size).toBe(result.warnings.length);
  });
});

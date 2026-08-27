import { describe, expect, it } from "vitest";
import { calculateEmbeddingCost } from "@/lib/calculations/embedding";

const pricing = { pricePerMillionTokens: 1 };

describe("calculateEmbeddingCost", () => {
  it("computes total tokens and cost for a single index pass", () => {
    const result = calculateEmbeddingCost({
      documents: 1000,
      avgTokensPerDocument: 1000,
      reindexesPerMonth: 0,
      pricing,
    });
    expect(result.totalTokens).toBe(1_000_000);
    expect(result.estimatedCost).toBeCloseTo(1);
    expect(result.estimatedEmbeddings).toBe(1000);
  });

  it("treats zero re-indexes as a single index pass, not zero", () => {
    const zero = calculateEmbeddingCost({
      documents: 10,
      avgTokensPerDocument: 100,
      reindexesPerMonth: 0,
      pricing,
    });
    const one = calculateEmbeddingCost({
      documents: 10,
      avgTokensPerDocument: 100,
      reindexesPerMonth: 1,
      pricing,
    });
    expect(zero.totalTokens).toBe(one.totalTokens);
  });

  it("scales linearly with re-index frequency", () => {
    const once = calculateEmbeddingCost({
      documents: 10,
      avgTokensPerDocument: 100,
      reindexesPerMonth: 1,
      pricing,
    });
    const twice = calculateEmbeddingCost({
      documents: 10,
      avgTokensPerDocument: 100,
      reindexesPerMonth: 2,
      pricing,
    });
    expect(twice.totalTokens).toBe(once.totalTokens * 2);
  });

  it("returns zero cost per document when there are no documents", () => {
    const result = calculateEmbeddingCost({
      documents: 0,
      avgTokensPerDocument: 100,
      reindexesPerMonth: 1,
      pricing,
    });
    expect(result.costPerDocument).toBe(0);
  });
});

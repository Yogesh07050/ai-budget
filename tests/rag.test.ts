import { describe, expect, it } from "vitest";
import { calculateRagChunks } from "@/lib/calculations/rag";

describe("calculateRagChunks", () => {
  it("returns a single chunk when total tokens fit within chunk size", () => {
    const result = calculateRagChunks({ totalTokens: 300, chunkSize: 500, chunkOverlap: 50 });
    expect(result.estimatedChunks).toBe(1);
    expect(result.warnings).toHaveLength(0);
  });

  it("computes effective chunk size as chunk size minus overlap", () => {
    const result = calculateRagChunks({ totalTokens: 5000, chunkSize: 500, chunkOverlap: 50 });
    expect(result.effectiveChunkSize).toBe(450);
  });

  it("computes chunk count via the sliding window formula", () => {
    // total=1000, chunkSize=500, overlap=0 => step=500
    // chunks = ceil((1000-500)/500) + 1 = 2
    const result = calculateRagChunks({ totalTokens: 1000, chunkSize: 500, chunkOverlap: 0 });
    expect(result.estimatedChunks).toBe(2);
  });

  it("flags overlap greater than or equal to chunk size as invalid", () => {
    const equal = calculateRagChunks({ totalTokens: 1000, chunkSize: 500, chunkOverlap: 500 });
    expect(equal.estimatedChunks).toBe(0);
    expect(equal.warnings.length).toBeGreaterThan(0);

    const greater = calculateRagChunks({ totalTokens: 1000, chunkSize: 500, chunkOverlap: 600 });
    expect(greater.estimatedChunks).toBe(0);
    expect(greater.warnings.length).toBeGreaterThan(0);
  });

  it("handles zero and negative chunk size or total tokens", () => {
    expect(calculateRagChunks({ totalTokens: 0, chunkSize: 500, chunkOverlap: 0 }).estimatedChunks).toBe(0);
    expect(calculateRagChunks({ totalTokens: 1000, chunkSize: 0, chunkOverlap: 0 }).estimatedChunks).toBe(0);
    expect(calculateRagChunks({ totalTokens: -100, chunkSize: 500, chunkOverlap: 0 }).estimatedChunks).toBe(0);
  });

  it("treats negative overlap as zero overlap", () => {
    const result = calculateRagChunks({ totalTokens: 1000, chunkSize: 500, chunkOverlap: -50 });
    expect(result.effectiveChunkSize).toBe(500);
  });

  it("warns on an extremely large chunk count", () => {
    const result = calculateRagChunks({ totalTokens: 10_000_000, chunkSize: 5, chunkOverlap: 0 });
    expect(result.estimatedChunks).toBeGreaterThan(1_000_000);
    expect(result.warnings.length).toBeGreaterThan(0);
  });
});

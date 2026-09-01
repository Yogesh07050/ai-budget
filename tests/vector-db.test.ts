import { describe, expect, it } from "vitest";
import { calculateVectorStorage, compareVectorDbs } from "@/lib/calculations/vector-db";

describe("calculateVectorStorage", () => {
  it("scales linearly with vector count", () => {
    const one = calculateVectorStorage({ vectorCount: 1_000_000, dimensions: 1536 });
    const two = calculateVectorStorage({ vectorCount: 2_000_000, dimensions: 1536 });
    expect(two.totalBytes).toBeCloseTo(one.totalBytes * 2, 0);
  });

  it("scales linearly with dimensions", () => {
    const small = calculateVectorStorage({ vectorCount: 100_000, dimensions: 768 });
    const large = calculateVectorStorage({ vectorCount: 100_000, dimensions: 1536 });
    expect(large.totalBytes).toBeCloseTo(small.totalBytes * 2, 0);
  });

  it("shrinks with quantized storage", () => {
    const float32 = calculateVectorStorage({ vectorCount: 100_000, dimensions: 1536 });
    const int8 = calculateVectorStorage({
      vectorCount: 100_000,
      dimensions: 1536,
      bytesPerDimension: 1,
    });
    expect(int8.totalBytes).toBeCloseTo(float32.totalBytes / 4, 0);
  });

  it("counts index overhead on top of the raw vectors", () => {
    const result = calculateVectorStorage({ vectorCount: 1_000_000, dimensions: 1536 });
    expect(result.indexOverheadBytes).toBeCloseTo(result.rawVectorBytes, 0);
    expect(result.totalBytes).toBeGreaterThan(result.rawVectorBytes);
  });

  it("multiplies by replica count", () => {
    const single = calculateVectorStorage({ vectorCount: 500_000, dimensions: 1024, replicas: 1 });
    const triple = calculateVectorStorage({ vectorCount: 500_000, dimensions: 1024, replicas: 3 });
    expect(triple.totalBytes).toBeCloseTo(single.totalBytes * 3, 0);
  });

  it("suggests quantization above a million vectors", () => {
    const result = calculateVectorStorage({ vectorCount: 5_000_000, dimensions: 1536 });
    expect(result.warnings.join(" ")).toMatch(/quantization/i);
  });

  it("returns zero rather than NaN for an empty collection", () => {
    const result = calculateVectorStorage({ vectorCount: 0, dimensions: 1536 });
    expect(result.totalBytes).toBe(0);
    expect(result.bytesPerVector).toBe(0);
  });
});

describe("compareVectorDbs", () => {
  const input = { vectorCount: 1_000_000, dimensions: 1536, queriesPerMonth: 1_000_000 };

  it("returns every vendor, cheapest first", () => {
    const rows = compareVectorDbs(input);
    expect(rows.length).toBeGreaterThan(3);
    for (let i = 1; i < rows.length; i += 1) {
      expect(rows[i].totalMonthlyUsd).toBeGreaterThanOrEqual(rows[i - 1].totalMonthlyUsd);
    }
  });

  it("splits cost into base, storage, and query components", () => {
    const [first] = compareVectorDbs(input);
    expect(first.totalMonthlyUsd).toBeCloseTo(
      first.baseCostUsd + first.storageCostUsd + first.queryCostUsd,
      6
    );
  });

  it("charges more for wider vectors", () => {
    const narrow = compareVectorDbs({ ...input, dimensions: 768 });
    const wide = compareVectorDbs({ ...input, dimensions: 3072 });

    const narrowPinecone = narrow.find((r) => r.db.id === "pinecone-serverless")!;
    const widePinecone = wide.find((r) => r.db.id === "pinecone-serverless")!;

    expect(widePinecone.storageCostUsd).toBeCloseTo(narrowPinecone.storageCostUsd * 4, 4);
  });

  it("charges only the base fee for an empty collection", () => {
    const rows = compareVectorDbs({ vectorCount: 0, dimensions: 1536, queriesPerMonth: 0 });
    for (const row of rows) {
      expect(row.totalMonthlyUsd).toBeCloseTo(row.db.baseMonthlyCost, 6);
    }
  });
});

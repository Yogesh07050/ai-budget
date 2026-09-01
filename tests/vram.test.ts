import { describe, expect, it } from "vitest";
import { calculateVram, inferArchitecture, QUANTIZATION_BYTES } from "@/lib/calculations/vram";

const BYTES_PER_GB = 1024 ** 3;

function baseInput(overrides: Partial<Parameters<typeof calculateVram>[0]> = {}) {
  return {
    paramsB: 70,
    quantization: "fp16" as const,
    contextTokens: 4096,
    concurrentRequests: 1,
    ...inferArchitecture(70),
    ...overrides,
  };
}

describe("calculateVram", () => {
  it("computes weight memory from parameter count and precision", () => {
    const result = calculateVram(baseInput({ contextTokens: 0 }));
    const expected = (70 * 1e9 * QUANTIZATION_BYTES.fp16) / BYTES_PER_GB;
    expect(result.weightsGb).toBeCloseTo(expected, 3);
  });

  it("halves weight memory at each quantization step", () => {
    const fp16 = calculateVram(baseInput({ quantization: "fp16", contextTokens: 0 }));
    const int8 = calculateVram(baseInput({ quantization: "int8", contextTokens: 0 }));
    const int4 = calculateVram(baseInput({ quantization: "int4", contextTokens: 0 }));

    expect(int8.weightsGb).toBeCloseTo(fp16.weightsGb / 2, 3);
    expect(int4.weightsGb).toBeCloseTo(fp16.weightsGb / 4, 3);
  });

  it("scales the KV cache linearly with context length", () => {
    const short = calculateVram(baseInput({ contextTokens: 1000 }));
    const long = calculateVram(baseInput({ contextTokens: 10_000 }));
    expect(long.kvCacheGb).toBeCloseTo(short.kvCacheGb * 10, 3);
  });

  it("scales the KV cache linearly with concurrency", () => {
    const one = calculateVram(baseInput({ concurrentRequests: 1 }));
    const eight = calculateVram(baseInput({ concurrentRequests: 8 }));
    expect(eight.kvCacheGb).toBeCloseTo(one.kvCachePerSequenceGb * 8, 3);
  });

  it("adds a 15% overhead margin on top of weights and cache", () => {
    const result = calculateVram(baseInput());
    expect(result.overheadGb).toBeCloseTo((result.weightsGb + result.kvCacheGb) * 0.15, 4);
    expect(result.totalGb).toBeCloseTo(
      result.weightsGb + result.kvCacheGb + result.overheadGb,
      4
    );
  });

  it("warns when the KV cache outgrows the weights", () => {
    const result = calculateVram(
      baseInput({ paramsB: 8, contextTokens: 128_000, concurrentRequests: 32, ...inferArchitecture(8) })
    );
    expect(result.kvCacheGb).toBeGreaterThan(result.weightsGb);
    expect(result.warnings.join(" ")).toMatch(/KV cache now exceeds the weights/i);
  });

  it("requires more cards as the model grows", () => {
    const small = calculateVram(baseInput({ paramsB: 8, ...inferArchitecture(8) }));
    const large = calculateVram(baseInput({ paramsB: 405, ...inferArchitecture(405) }));

    const smallH100 = small.fittingGpus.find((f) => f.gpu.id === "h100");
    const largeH100 = large.fittingGpus.find((f) => f.gpu.id === "h100");

    expect(smallH100).toBeDefined();
    expect(largeH100?.count ?? 99).toBeGreaterThan(smallH100!.count);
  });

  it("handles zero-size input without producing NaN", () => {
    const result = calculateVram(baseInput({ paramsB: 0, contextTokens: 0 }));
    expect(Number.isFinite(result.totalGb)).toBe(true);
    expect(result.totalGb).toBe(0);
  });
});

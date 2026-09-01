import { GPU_PRICING } from "@/lib/pricing/infrastructure";
import type { GpuPricing } from "@/lib/types";

/**
 * VRAM requirements for running an open-weights model locally.
 *
 * The headline number is weights + KV cache + a runtime overhead margin.
 * Weights dominate at short context; the KV cache dominates at long context
 * and high concurrency, which is the part people forget and the reason a
 * "70B fits in 48GB" rule of thumb breaks in production.
 */

export type Quantization = "fp16" | "int8" | "int4";

export const QUANTIZATION_BYTES: Record<Quantization, number> = {
  fp16: 2,
  int8: 1,
  int4: 0.5,
};

export const QUANTIZATION_LABELS: Record<Quantization, string> = {
  fp16: "FP16 / BF16 (full quality)",
  int8: "INT8 / Q8 (near-lossless)",
  int4: "INT4 / Q4 (noticeable loss)",
};

const BYTES_PER_GB = 1024 ** 3;

/**
 * Runtime overhead — CUDA context, activations, fragmentation, the
 * framework itself. A flat 15% margin is the widely-used planning figure
 * and errs toward "you need more than you think".
 */
const OVERHEAD_FACTOR = 0.15;

export interface VramInput {
  /** Model size in billions of parameters. */
  paramsB: number;
  quantization: Quantization;
  /** Tokens of context held per concurrent sequence. */
  contextTokens: number;
  /** Sequences served simultaneously. */
  concurrentRequests: number;
  /** Transformer layer count — drives KV cache size. */
  layers: number;
  /** Model hidden dimension — drives KV cache size. */
  hiddenSize: number;
  /**
   * Grouped-query attention ratio: KV heads ÷ attention heads. Modern models
   * use GQA (often 1/8), which shrinks the KV cache dramatically. 1 = full
   * multi-head attention.
   */
  gqaRatio: number;
  /** KV cache is commonly kept at fp16 even when weights are quantized. */
  kvCacheBytes?: number;
}

export interface VramResult {
  weightsGb: number;
  kvCacheGb: number;
  overheadGb: number;
  totalGb: number;
  /** KV cache for a single sequence — useful for reasoning about concurrency. */
  kvCachePerSequenceGb: number;
  fittingGpus: GpuFit[];
  warnings: string[];
}

export interface GpuFit {
  gpu: GpuPricing;
  /** How many of this GPU are needed to hold the model. */
  count: number;
  totalVramGb: number;
  hourlyUsd: number;
  monthlyUsd: number;
}

const HOURS_PER_MONTH = 730;

/**
 * Architecture defaults inferred from parameter count. Real configs vary,
 * but these track published Llama-family shapes closely enough for planning
 * and let the tool work from a single "how big is the model" input.
 */
export function inferArchitecture(paramsB: number): { layers: number; hiddenSize: number; gqaRatio: number } {
  if (paramsB <= 4) return { layers: 32, hiddenSize: 3072, gqaRatio: 0.125 };
  if (paramsB <= 10) return { layers: 32, hiddenSize: 4096, gqaRatio: 0.125 };
  if (paramsB <= 16) return { layers: 40, hiddenSize: 5120, gqaRatio: 0.125 };
  if (paramsB <= 40) return { layers: 48, hiddenSize: 6144, gqaRatio: 0.125 };
  if (paramsB <= 80) return { layers: 80, hiddenSize: 8192, gqaRatio: 0.125 };
  if (paramsB <= 150) return { layers: 88, hiddenSize: 12288, gqaRatio: 0.125 };
  return { layers: 126, hiddenSize: 16384, gqaRatio: 0.125 };
}

export function calculateVram(input: VramInput): VramResult {
  const warnings: string[] = [];

  const paramsB = Math.max(input.paramsB, 0);
  const contextTokens = Math.max(input.contextTokens, 0);
  const concurrent = Math.max(input.concurrentRequests, 1);
  const kvBytes = input.kvCacheBytes ?? 2;

  const weightsGb = (paramsB * 1e9 * QUANTIZATION_BYTES[input.quantization]) / BYTES_PER_GB;

  // KV cache = 2 (K and V) × layers × head_dim_total × bytes × tokens,
  // where head_dim_total is the hidden size scaled by the GQA ratio.
  const kvPerToken = 2 * input.layers * input.hiddenSize * input.gqaRatio * kvBytes;
  const kvCachePerSequenceGb = (kvPerToken * contextTokens) / BYTES_PER_GB;
  const kvCacheGb = kvCachePerSequenceGb * concurrent;

  const subtotal = weightsGb + kvCacheGb;
  const overheadGb = subtotal * OVERHEAD_FACTOR;
  const totalGb = subtotal + overheadGb;

  if (input.quantization === "int4") {
    warnings.push(
      "INT4 roughly halves memory again versus INT8, but quality loss is measurable — benchmark before shipping it."
    );
  }
  if (kvCacheGb > weightsGb) {
    warnings.push(
      "The KV cache now exceeds the weights. Context length and concurrency, not model size, are driving your VRAM — consider shorter context or paged attention."
    );
  }
  if (concurrent > 32) {
    warnings.push(
      "At this concurrency, real servers use paged/continuous batching (vLLM, TGI), which allocates KV memory dynamically and beats this flat estimate."
    );
  }

  const fittingGpus = GPU_PRICING.map((gpu) => {
    const count = Math.max(1, Math.ceil(totalGb / gpu.vramGb));
    const hourlyUsd = gpu.hourlyUsd * count;
    return {
      gpu,
      count,
      totalVramGb: gpu.vramGb * count,
      hourlyUsd,
      monthlyUsd: hourlyUsd * HOURS_PER_MONTH,
    };
  })
    .filter((fit) => fit.count <= 8)
    .sort((a, b) => a.hourlyUsd - b.hourlyUsd);

  if (fittingGpus.length === 0) {
    warnings.push("No single-node GPU configuration under 8 cards fits this model — you need multi-node inference.");
  }

  return {
    weightsGb,
    kvCacheGb,
    kvCachePerSequenceGb,
    overheadGb,
    totalGb,
    fittingGpus,
    warnings,
  };
}

import type { ModelPricing } from "@/lib/types";
import { CACHE_WRITE_MULTIPLIER } from "@/lib/pricing/models";

/**
 * Prompt caching and batch API savings.
 *
 * Caching is the single largest cost lever most teams never pull: a cached
 * input token costs 10% of list on Anthropic and 50% on OpenAI. It only pays
 * off when a large prefix is reused often enough to amortise the write
 * premium — which is what this models, rather than assuming free savings.
 */

export interface CachingInput {
  /** Tokens in the stable, reusable prefix (system prompt, tools, documents). */
  cacheablePrefixTokens: number;
  /** Tokens that differ every request and can never be cached. */
  variableInputTokens: number;
  outputTokens: number;
  requestsPerMonth: number;
  /** Fraction of requests that hit a warm cache (0–1). */
  cacheHitRate: number;
  pricing: ModelPricing;
}

export interface CachingResult {
  baselineMonthlyUsd: number;
  cachedMonthlyUsd: number;
  monthlySavingUsd: number;
  savingPercentage: number;
  cacheWriteCostUsd: number;
  /** Cache hit rate above which caching stops losing money. */
  breakEvenHitRate: number;
  supportsCaching: boolean;
  warnings: string[];
}

export function calculateCachingSavings(input: CachingInput): CachingResult {
  const warnings: string[] = [];

  const requests = Math.max(input.requestsPerMonth, 0);
  const hitRate = Math.min(Math.max(input.cacheHitRate, 0), 1);
  const prefix = Math.max(input.cacheablePrefixTokens, 0);
  const variable = Math.max(input.variableInputTokens, 0);
  const output = Math.max(input.outputTokens, 0);

  const inputPrice = input.pricing.inputPricePerMillionTokens / 1_000_000;
  const outputPrice = input.pricing.outputPricePerMillionTokens / 1_000_000;
  const supportsCaching = input.pricing.cachedInputPricePerMillionTokens !== undefined;
  const cachedPrice = supportsCaching
    ? input.pricing.cachedInputPricePerMillionTokens! / 1_000_000
    : inputPrice;

  // The write premium only exists where caching does. Applying it to a model
  // with no cached rate would invent a penalty for a feature that isn't
  // being used, and report a loss where the real answer is "no change".
  const writeMultiplier = supportsCaching
    ? (CACHE_WRITE_MULTIPLIER[input.pricing.provider] ?? 1)
    : 1;

  const baselinePerRequest = (prefix + variable) * inputPrice + output * outputPrice;
  const baselineMonthlyUsd = baselinePerRequest * requests;

  // A miss pays the write premium on the prefix; a hit pays the cheap rate.
  const hits = requests * hitRate;
  const misses = requests - hits;

  const hitCost = hits * (prefix * cachedPrice + variable * inputPrice + output * outputPrice);
  const missCost =
    misses * (prefix * inputPrice * writeMultiplier + variable * inputPrice + output * outputPrice);

  const cachedMonthlyUsd = hitCost + missCost;
  const cacheWriteCostUsd = misses * prefix * inputPrice * (writeMultiplier - 1);

  const monthlySavingUsd = baselineMonthlyUsd - cachedMonthlyUsd;
  const savingPercentage =
    baselineMonthlyUsd > 0 ? (monthlySavingUsd / baselineMonthlyUsd) * 100 : 0;

  // Break-even: hitRate where the write premium on misses equals the saving
  // on hits. Solving p·(in−cached) = (1−p)·in·(writeMult−1) for p.
  const savingPerHit = prefix * (inputPrice - cachedPrice);
  const costPerMiss = prefix * inputPrice * (writeMultiplier - 1);
  const breakEvenHitRate =
    savingPerHit + costPerMiss > 0 ? costPerMiss / (savingPerHit + costPerMiss) : 0;

  if (!supportsCaching) {
    warnings.push(
      `${input.pricing.displayName} has no cached-input rate recorded here, so this shows no saving. Check the provider's docs — caching may still be available.`
    );
  }
  if (prefix < 1024) {
    warnings.push(
      "Providers enforce a minimum cacheable prefix (commonly 1024–2048 tokens). Below that, caching does not engage at all."
    );
  }
  if (hitRate < breakEvenHitRate) {
    warnings.push(
      `At this hit rate caching costs more than it saves. You need above ${(breakEvenHitRate * 100).toFixed(0)}% hits to come out ahead.`
    );
  }
  if (prefix > 0 && variable / Math.max(prefix, 1) > 3) {
    warnings.push(
      "Most of your input is variable, so there is little to cache. Restructuring the prompt to put stable content first would help."
    );
  }

  return {
    baselineMonthlyUsd,
    cachedMonthlyUsd,
    monthlySavingUsd,
    savingPercentage,
    cacheWriteCostUsd,
    breakEvenHitRate,
    supportsCaching,
    warnings,
  };
}

export interface BatchInput {
  inputTokens: number;
  outputTokens: number;
  requestsPerMonth: number;
  /** Fraction of traffic that can tolerate async processing (0–1). */
  batchableFraction: number;
  pricing: ModelPricing;
}

export interface BatchResult {
  realtimeMonthlyUsd: number;
  mixedMonthlyUsd: number;
  monthlySavingUsd: number;
  savingPercentage: number;
  discount: number;
  supportsBatch: boolean;
  warnings: string[];
}

/**
 * Batch APIs trade latency for roughly 50% off. The win is bounded by how
 * much of your traffic can actually wait, which is the input people
 * overestimate.
 */
export function calculateBatchSavings(input: BatchInput): BatchResult {
  const warnings: string[] = [];
  const discount = input.pricing.batchDiscount ?? 0;
  const supportsBatch = discount > 0;

  const requests = Math.max(input.requestsPerMonth, 0);
  const fraction = Math.min(Math.max(input.batchableFraction, 0), 1);

  const perRequest =
    (input.inputTokens * input.pricing.inputPricePerMillionTokens +
      input.outputTokens * input.pricing.outputPricePerMillionTokens) /
    1_000_000;

  const realtimeMonthlyUsd = perRequest * requests;
  const batched = requests * fraction;
  const realtime = requests - batched;
  const mixedMonthlyUsd = realtime * perRequest + batched * perRequest * (1 - discount);

  const monthlySavingUsd = realtimeMonthlyUsd - mixedMonthlyUsd;

  if (!supportsBatch) {
    warnings.push(`No batch discount is recorded for ${input.pricing.displayName}.`);
  }
  if (fraction > 0) {
    warnings.push(
      "Batch APIs typically return within 24 hours with no latency guarantee. Only route work that genuinely tolerates that — evals, backfills, enrichment, digests."
    );
  }

  return {
    realtimeMonthlyUsd,
    mixedMonthlyUsd,
    monthlySavingUsd,
    savingPercentage:
      realtimeMonthlyUsd > 0 ? (monthlySavingUsd / realtimeMonthlyUsd) * 100 : 0,
    discount,
    supportsBatch,
    warnings,
  };
}

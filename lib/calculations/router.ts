import type { ModelPricing } from "@/lib/types";

/**
 * Model routing simulator.
 *
 * Routing easy traffic to a cheap model and hard traffic to a frontier model
 * is the highest-leverage optimization most teams have available, but the
 * saving is hard to intuit because it depends on the traffic split, not the
 * price ratio. This computes the blended cost for an arbitrary split.
 */

export interface RouteLeg {
  /** Share of total traffic sent to this model (0–1). */
  share: number;
  pricing: ModelPricing;
  label?: string;
}

export interface RouterInput {
  legs: RouteLeg[];
  inputTokens: number;
  outputTokens: number;
  requestsPerMonth: number;
  /** The single model you would otherwise have used for everything. */
  baseline: ModelPricing;
}

export interface RouterLegResult {
  label: string;
  pricing: ModelPricing;
  share: number;
  requests: number;
  monthlyCostUsd: number;
}

export interface RouterResult {
  legs: RouterLegResult[];
  blendedMonthlyUsd: number;
  baselineMonthlyUsd: number;
  monthlySavingUsd: number;
  savingPercentage: number;
  blendedCostPerRequestUsd: number;
  /** Effective blended price per million tokens across the whole mix. */
  blendedPricePerMillion: number;
  warnings: string[];
}

function costPerRequest(pricing: ModelPricing, inputTokens: number, outputTokens: number): number {
  return (
    (inputTokens * pricing.inputPricePerMillionTokens +
      outputTokens * pricing.outputPricePerMillionTokens) /
    1_000_000
  );
}

export function calculateRouterCost(input: RouterInput): RouterResult {
  const warnings: string[] = [];
  const requests = Math.max(input.requestsPerMonth, 0);

  const shareTotal = input.legs.reduce((sum, leg) => sum + Math.max(leg.share, 0), 0);
  if (shareTotal <= 0) {
    return {
      legs: [],
      blendedMonthlyUsd: 0,
      baselineMonthlyUsd: 0,
      monthlySavingUsd: 0,
      savingPercentage: 0,
      blendedCostPerRequestUsd: 0,
      blendedPricePerMillion: 0,
      warnings: ["Assign at least one route a non-zero share of traffic."],
    };
  }

  if (Math.abs(shareTotal - 1) > 0.001) {
    warnings.push(
      `Route shares add up to ${(shareTotal * 100).toFixed(0)}%, so they have been normalised to 100% for this estimate.`
    );
  }

  const legs: RouterLegResult[] = input.legs
    .filter((leg) => leg.share > 0)
    .map((leg) => {
      const normalisedShare = leg.share / shareTotal;
      const legRequests = requests * normalisedShare;
      return {
        label: leg.label ?? leg.pricing.displayName,
        pricing: leg.pricing,
        share: normalisedShare,
        requests: legRequests,
        monthlyCostUsd:
          legRequests * costPerRequest(leg.pricing, input.inputTokens, input.outputTokens),
      };
    });

  const blendedMonthlyUsd = legs.reduce((sum, leg) => sum + leg.monthlyCostUsd, 0);
  const baselineMonthlyUsd =
    requests * costPerRequest(input.baseline, input.inputTokens, input.outputTokens);

  const monthlySavingUsd = baselineMonthlyUsd - blendedMonthlyUsd;
  const totalTokens = (input.inputTokens + input.outputTokens) * requests;

  if (monthlySavingUsd < 0) {
    warnings.push(
      "This mix costs more than the baseline model on its own — at least one route is pricier than what you would have used anyway."
    );
  }
  const cheapShare = legs
    .filter((leg) => leg.pricing.tier === "economy")
    .reduce((sum, leg) => sum + leg.share, 0);
  if (cheapShare > 0.9) {
    warnings.push(
      "Over 90% of traffic goes to economy models. Verify quality on your hardest cases — routing saves nothing if it forces retries or human escalation."
    );
  }
  warnings.push(
    "Routing needs a classifier to decide which request goes where. That classifier costs tokens too — budget a small model call, or a heuristic, on top of this."
  );

  return {
    legs,
    blendedMonthlyUsd,
    baselineMonthlyUsd,
    monthlySavingUsd,
    savingPercentage:
      baselineMonthlyUsd > 0 ? (monthlySavingUsd / baselineMonthlyUsd) * 100 : 0,
    blendedCostPerRequestUsd: requests > 0 ? blendedMonthlyUsd / requests : 0,
    blendedPricePerMillion:
      totalTokens > 0 ? (blendedMonthlyUsd / totalTokens) * 1_000_000 : 0,
    warnings,
  };
}

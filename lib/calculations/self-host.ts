/**
 * API vs self-hosting break-even.
 *
 * An API bills per token and costs nothing at idle. A GPU bills per hour
 * whether or not it serves traffic. So self-hosting wins only above a volume
 * threshold — this finds that threshold rather than declaring a winner.
 */

export interface SelfHostInput {
  /** Monthly token volume, input + output combined. */
  monthlyTokens: number;
  /** Blended API price per million tokens for the model being replaced. */
  apiPricePerMillionTokens: number;
  /** Hourly cost of the GPU instance(s) needed to serve the model. */
  gpuHourlyUsd: number;
  /** How many hours a month the instance runs. 730 = always on. */
  hoursPerMonth: number;
  /** Sustained output tokens/sec the deployment achieves under load. */
  tokensPerSecond: number;
  /** Monthly engineering cost of running it — the line most comparisons omit. */
  monthlyOpsCostUsd: number;
}

export interface SelfHostResult {
  apiMonthlyCost: number;
  gpuMonthlyCost: number;
  selfHostMonthlyCost: number;
  /** Positive means self-hosting is cheaper by this much per month. */
  monthlySavingUsd: number;
  /** Monthly token volume at which the two options cost the same. */
  breakEvenTokens: number | null;
  /** Maximum tokens the deployment can physically serve in a month. */
  monthlyCapacityTokens: number;
  capacityUtilisation: number;
  effectiveSelfHostPricePerMillion: number;
  recommendation: "api" | "self-host" | "close";
  warnings: string[];
}

const SECONDS_PER_MONTH_AT = (hours: number) => hours * 3600;

export function calculateSelfHostBreakEven(input: SelfHostInput): SelfHostResult {
  const warnings: string[] = [];

  const monthlyTokens = Math.max(input.monthlyTokens, 0);
  const hoursPerMonth = Math.min(Math.max(input.hoursPerMonth, 0), 744);
  const tokensPerSecond = Math.max(input.tokensPerSecond, 0);

  const apiMonthlyCost = (monthlyTokens / 1_000_000) * input.apiPricePerMillionTokens;
  const gpuMonthlyCost = input.gpuHourlyUsd * hoursPerMonth;
  const selfHostMonthlyCost = gpuMonthlyCost + Math.max(input.monthlyOpsCostUsd, 0);

  const monthlyCapacityTokens = tokensPerSecond * SECONDS_PER_MONTH_AT(hoursPerMonth);
  const capacityUtilisation =
    monthlyCapacityTokens > 0 ? (monthlyTokens / monthlyCapacityTokens) * 100 : Infinity;

  // Self-hosting is a fixed monthly cost, so break-even is simply the token
  // volume whose API bill equals it.
  const breakEvenTokens =
    input.apiPricePerMillionTokens > 0
      ? (selfHostMonthlyCost / input.apiPricePerMillionTokens) * 1_000_000
      : null;

  const effectiveSelfHostPricePerMillion =
    monthlyTokens > 0 ? (selfHostMonthlyCost / monthlyTokens) * 1_000_000 : Infinity;

  const monthlySavingUsd = apiMonthlyCost - selfHostMonthlyCost;

  // "Close" guards against presenting a 3% difference as a decision — well
  // inside the error bars of every input on this page.
  const relativeGap =
    Math.max(apiMonthlyCost, selfHostMonthlyCost) > 0
      ? Math.abs(monthlySavingUsd) / Math.max(apiMonthlyCost, selfHostMonthlyCost)
      : 0;

  let recommendation: SelfHostResult["recommendation"];
  if (relativeGap < 0.15) recommendation = "close";
  else recommendation = monthlySavingUsd > 0 ? "self-host" : "api";

  if (monthlyCapacityTokens > 0 && monthlyTokens > monthlyCapacityTokens) {
    warnings.push(
      "Your volume exceeds what this deployment can serve — you would need more replicas, which raises the self-hosted cost proportionally."
    );
  }
  if (capacityUtilisation < 10 && Number.isFinite(capacityUtilisation)) {
    warnings.push(
      "The GPU would sit under 10% utilised. You are paying for idle silicon; an API is almost certainly the better choice at this volume."
    );
  }
  if (input.monthlyOpsCostUsd === 0) {
    warnings.push(
      "Ops cost is set to zero. Self-hosting realistically carries engineering time for deployment, monitoring, upgrades, and on-call — add it for an honest comparison."
    );
  }
  if (hoursPerMonth < 730) {
    warnings.push(
      "Running less than 24/7 means cold starts. Scale-to-zero GPU services trade latency for cost — make sure that trade is acceptable."
    );
  }

  return {
    apiMonthlyCost,
    gpuMonthlyCost,
    selfHostMonthlyCost,
    monthlySavingUsd,
    breakEvenTokens,
    monthlyCapacityTokens,
    capacityUtilisation,
    effectiveSelfHostPricePerMillion,
    recommendation,
    warnings,
  };
}

/**
 * Cost curves for both options across a range of monthly volumes, for the
 * break-even chart. Self-hosting is flat; the API is linear from the origin.
 */
export function selfHostCurve(
  input: SelfHostInput,
  steps = 12
): { labels: string[]; apiSeries: number[]; selfHostSeries: number[] } {
  const base = calculateSelfHostBreakEven(input);
  const maxTokens = Math.max(input.monthlyTokens * 2, (base.breakEvenTokens ?? 0) * 2, 1_000_000);

  const labels: string[] = [];
  const apiSeries: number[] = [];
  const selfHostSeries: number[] = [];

  for (let i = 0; i <= steps; i += 1) {
    const tokens = (maxTokens / steps) * i;
    labels.push(`${(tokens / 1_000_000).toFixed(0)}M`);
    apiSeries.push((tokens / 1_000_000) * input.apiPricePerMillionTokens);
    selfHostSeries.push(base.selfHostMonthlyCost);
  }

  return { labels, apiSeries, selfHostSeries };
}

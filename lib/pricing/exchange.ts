/**
 * Provider API pricing is denominated in USD by OpenAI, Anthropic, and
 * Google. AI Budget displays computed costs in INR, so we convert at a
 * single, centrally-maintained market rate.
 *
 * This is a market exchange rate, not a provider-quoted price — it moves
 * daily. Update USD_TO_INR_RATE periodically; do not let it silently go
 * stale for months.
 */
export const USD_TO_INR_RATE = 95.5;
export const EXCHANGE_RATE_SOURCE = "Market mid-rate (e.g. xe.com, Wise)";
export const EXCHANGE_RATE_LAST_UPDATED = "2026-08-27";

export function usdToInr(usd: number): number {
  return usd * USD_TO_INR_RATE;
}

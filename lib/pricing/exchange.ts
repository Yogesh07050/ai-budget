/**
 * Legacy USD→INR helper.
 *
 * Display currency now lives in `lib/pricing/currency.ts`, which supports
 * USD (the default, and how providers actually bill), INR, EUR, and GBP.
 * This module remains so older call sites keep compiling; prefer
 * `useCurrency()` in client components and `formatUSD` on the server.
 */
import { CURRENCIES, EXCHANGE_RATE_LAST_UPDATED, EXCHANGE_RATE_SOURCE } from "./currency";

export const USD_TO_INR_RATE = CURRENCIES.INR.rateFromUsd;
export { EXCHANGE_RATE_SOURCE, EXCHANGE_RATE_LAST_UPDATED };

export function usdToInr(usd: number): number {
  return usd * USD_TO_INR_RATE;
}

/**
 * Multi-currency display.
 *
 * Providers (OpenAI, Anthropic, Google, ...) denominate every rate in USD,
 * so USD is the base unit everywhere in the calculation engine and the
 * default display currency. Other currencies are a *display* conversion
 * applied at the last moment, at a single centrally-maintained market rate.
 *
 * These are market mid-rates, not provider-quoted prices — they move daily.
 * Refresh them periodically; do not let them silently go stale for months.
 */
export type CurrencyCode = "USD" | "INR" | "EUR" | "GBP";

export interface CurrencyDefinition {
  code: CurrencyCode;
  label: string;
  symbol: string;
  /** BCP-47 locale used for Intl.NumberFormat grouping conventions. */
  locale: string;
  /** Multiply a USD amount by this to get the target currency. */
  rateFromUsd: number;
}

export const EXCHANGE_RATE_SOURCE = "Market mid-rate (e.g. xe.com, Wise)";
export const EXCHANGE_RATE_LAST_UPDATED = "2026-08-31";

export const CURRENCIES: Record<CurrencyCode, CurrencyDefinition> = {
  USD: { code: "USD", label: "US Dollar", symbol: "$", locale: "en-US", rateFromUsd: 1 },
  INR: { code: "INR", label: "Indian Rupee", symbol: "₹", locale: "en-IN", rateFromUsd: 95.5 },
  EUR: { code: "EUR", label: "Euro", symbol: "€", locale: "de-DE", rateFromUsd: 0.92 },
  GBP: { code: "GBP", label: "British Pound", symbol: "£", locale: "en-GB", rateFromUsd: 0.79 },
};

export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];

export const DEFAULT_CURRENCY: CurrencyCode = "USD";

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && value in CURRENCIES;
}

export function convertFromUsd(usd: number, currency: CurrencyCode): number {
  return usd * CURRENCIES[currency].rateFromUsd;
}

/**
 * Formats a USD-denominated amount in the target currency.
 *
 * Costs here span many orders of magnitude — a per-request cost can be
 * $0.000004 while a monthly bill is $48,000 — so precision adapts to
 * magnitude rather than being fixed at 2 decimals, which would render
 * every small number as "$0.00".
 */
export function formatCurrency(
  usdValue: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
  options?: { maximumFractionDigits?: number; compact?: boolean }
): string {
  if (!Number.isFinite(usdValue)) return "—";

  const def = CURRENCIES[currency];
  const value = convertFromUsd(usdValue, currency);
  const abs = Math.abs(value);

  const maximumFractionDigits =
    options?.maximumFractionDigits ??
    (abs === 0 ? 2 : abs < 0.0001 ? 8 : abs < 0.01 ? 6 : abs < 1 ? 4 : abs < 1000 ? 2 : 0);

  return new Intl.NumberFormat(def.locale, {
    style: "currency",
    currency: def.code,
    notation: options?.compact && abs >= 10_000 ? "compact" : "standard",
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(value);
}

/**
 * Best-guess currency from the browser's locale, used only as the initial
 * value when the visitor has no saved preference. Everyone else gets USD,
 * which is how providers actually bill.
 */
export function guessCurrencyFromLocale(locale: string | undefined): CurrencyCode {
  if (!locale) return DEFAULT_CURRENCY;
  const lower = locale.toLowerCase();
  if (lower.includes("-in") || lower === "hi") return "INR";
  if (lower.includes("-gb")) return "GBP";
  const euroRegions = ["-de", "-fr", "-es", "-it", "-nl", "-ie", "-pt", "-at", "-fi", "-be"];
  if (euroRegions.some((r) => lower.includes(r))) return "EUR";
  return DEFAULT_CURRENCY;
}

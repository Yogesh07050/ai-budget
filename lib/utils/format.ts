import { usdToInr } from "@/lib/pricing/exchange";

/** Formats a USD amount as USD — used only for showing a provider's own quoted rate. */
export function formatUSD(value: number, options?: { maximumFractionDigits?: number }): string {
  if (!Number.isFinite(value)) return "—";
  const maximumFractionDigits = options?.maximumFractionDigits ?? (Math.abs(value) < 1 ? 4 : 2);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(value);
}

/** Converts a USD amount to INR and formats it — the default for computed cost results. */
export function formatINR(usdValue: number, options?: { maximumFractionDigits?: number }): string {
  if (!Number.isFinite(usdValue)) return "—";
  const inrValue = usdToInr(usdValue);
  const maximumFractionDigits = options?.maximumFractionDigits ?? (Math.abs(inrValue) < 1 ? 4 : 2);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(inrValue);
}

export function formatNumber(value: number, maximumFractionDigits = 0): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
}

/** Compact large-number formatting, e.g. 1.2M, 10.5K. */
export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatTokens(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `${formatCompactNumber(value)} tokens`;
}

export function formatPercentage(value: number, maximumFractionDigits = 1): string {
  if (!Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value)}%`;
}

export function formatMetric(value: number | null, maximumFractionDigits = 4): string {
  if (value === null || !Number.isFinite(value)) return "Undefined";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits }).format(value);
}

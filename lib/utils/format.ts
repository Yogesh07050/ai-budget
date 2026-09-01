import { formatCurrency, convertFromUsd } from "@/lib/pricing/currency";

/**
 * Formats a USD amount as USD.
 *
 * Used for a provider's own quoted rate (which is always USD) and as the
 * default for computed costs in server-rendered contexts. Interactive
 * components should prefer `useCurrency().format` so the number follows the
 * visitor's chosen display currency.
 */
export function formatUSD(value: number, options?: { maximumFractionDigits?: number }): string {
  return formatCurrency(value, "USD", options);
}

/**
 * @deprecated Kept so existing server-rendered call sites keep working.
 * Prefer `useCurrency().format` in client components, or `formatUSD` when
 * quoting a provider's raw rate.
 */
export function formatINR(usdValue: number, options?: { maximumFractionDigits?: number }): string {
  return formatCurrency(usdValue, "INR", options);
}

export { convertFromUsd };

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

/** Human-readable byte size, e.g. "1.4 GB". */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value < 10 && unit > 0 ? 2 : value < 100 && unit > 0 ? 1 : 0)} ${units[unit]}`;
}

/** Duration in seconds rendered as a human phrase, e.g. "2.4s", "3m 20s". */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 1) return `${Math.round(seconds * 1000)}ms`;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const mins = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  if (mins < 60) return `${mins}m ${rem}s`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ${mins % 60}m`;
}

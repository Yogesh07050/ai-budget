"use client";

import { useCurrency } from "@/components/providers/CurrencyProvider";
import { CURRENCIES, CURRENCY_CODES, type CurrencyCode } from "@/lib/pricing/currency";

/**
 * Display-currency switcher. Provider rates are quoted in USD, so USD is the
 * default and everything else is a clearly-labelled conversion.
 */
export function CurrencyToggle({ className }: { className?: string }) {
  const { currency, setCurrency } = useCurrency();

  return (
    <label className={className}>
      <span className="sr-only">Display currency</span>
      <select
        value={currency}
        onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
        aria-label="Display currency"
        title="Provider pricing is quoted in USD; other currencies are converted at a market rate."
        className="h-9 cursor-pointer rounded-md border border-border bg-background px-2 text-sm font-medium text-foreground outline-none transition-colors hover:border-accent/40 focus:border-accent"
      >
        {CURRENCY_CODES.map((code) => (
          <option key={code} value={code}>
            {CURRENCIES[code].symbol} {code}
          </option>
        ))}
      </select>
    </label>
  );
}

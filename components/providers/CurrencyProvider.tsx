"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  CURRENCIES,
  DEFAULT_CURRENCY,
  formatCurrency,
  guessCurrencyFromLocale,
  isCurrencyCode,
  type CurrencyCode,
} from "@/lib/pricing/currency";
import { trackCurrencyChanged } from "@/lib/analytics";

const STORAGE_KEY = "aibudget-currency";

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  /** Formats a USD-denominated amount in the active display currency. */
  format: (usdValue: number, options?: { maximumFractionDigits?: number; compact?: boolean }) => string;
  symbol: string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  // Always start at USD so the server render and the first client render
  // agree; the saved preference is applied after mount. Reading storage
  // during render would produce a hydration mismatch on every money value
  // on the page.
  const [currency, setCurrencyState] = useState<CurrencyCode>(DEFAULT_CURRENCY);

  useEffect(() => {
    let next: CurrencyCode | null = null;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isCurrencyCode(saved)) next = saved;
    } catch {
      // Storage unavailable (private browsing) — fall through to locale.
    }
    if (!next) next = guessCurrencyFromLocale(navigator.language);
    if (next !== DEFAULT_CURRENCY) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration of a stored/locale preference
      setCurrencyState(next);
    }
  }, []);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    trackCurrencyChanged(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // Preference just won't persist across visits.
    }
  }, []);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      setCurrency,
      format: (usdValue, options) => formatCurrency(usdValue, currency, options),
      symbol: CURRENCIES[currency].symbol,
    }),
    [currency, setCurrency]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

/**
 * Access the active display currency. Falls back to USD formatting when used
 * outside a provider so a stray component renders sane numbers rather than
 * throwing.
 */
export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (ctx) return ctx;
  return {
    currency: DEFAULT_CURRENCY,
    setCurrency: () => {},
    format: (usdValue, options) => formatCurrency(usdValue, DEFAULT_CURRENCY, options),
    symbol: CURRENCIES[DEFAULT_CURRENCY].symbol,
  };
}

"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MODEL_PRICING, modelKey } from "@/lib/pricing/models";
import type { ModelPricing } from "@/lib/types";

const STORAGE_KEY = "aibudget-compare-tray";
const MAX_TRAY = 6;

interface CompareTrayValue {
  keys: string[];
  models: ModelPricing[];
  add: (key: string) => void;
  remove: (key: string) => void;
  toggle: (key: string) => void;
  clear: () => void;
  has: (key: string) => boolean;
  isFull: boolean;
}

const CompareTrayContext = createContext<CompareTrayValue | null>(null);

/**
 * A persistent set of models the visitor is weighing up.
 *
 * Comparison was strictly pairwise: pick two, get a page. Real shortlists are
 * three or four models, so this collects them from anywhere — the pricing
 * table, a model page, a ranking — and compares them together.
 *
 * Capped at six because the categorical chart palette has six slots, and a
 * seventh series would mean either cycling a hue or generating one, both of
 * which break the colourblind-safe ordering.
 */
export function CompareTrayProvider({ children }: { children: React.ReactNode }) {
  const [keys, setKeys] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed)) return;

      // Drop anything that no longer exists in the pricing database, so a
      // removed model can't linger in a stale tray forever.
      const valid = parsed
        .filter((v): v is string => typeof v === "string")
        .filter((k) => MODEL_PRICING.some((m) => modelKey(m) === k))
        .slice(0, MAX_TRAY);

      if (valid.length > 0) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydration from localStorage
        setKeys(valid);
      }
    } catch {
      // Storage unavailable — the tray just starts empty.
    }
  }, []);

  const persist = useCallback((next: string[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Non-fatal; the tray still works for this page view.
    }
    return next;
  }, []);

  const add = useCallback(
    (key: string) => {
      setKeys((prev) =>
        prev.includes(key) || prev.length >= MAX_TRAY ? prev : persist([...prev, key])
      );
    },
    [persist]
  );

  const remove = useCallback(
    (key: string) => {
      setKeys((prev) => persist(prev.filter((k) => k !== key)));
    },
    [persist]
  );

  const toggle = useCallback(
    (key: string) => {
      setKeys((prev) =>
        prev.includes(key)
          ? persist(prev.filter((k) => k !== key))
          : prev.length >= MAX_TRAY
            ? prev
            : persist([...prev, key])
      );
    },
    [persist]
  );

  const clear = useCallback(() => setKeys(persist([])), [persist]);

  const value = useMemo<CompareTrayValue>(() => {
    const models = keys
      .map((k) => MODEL_PRICING.find((m) => modelKey(m) === k))
      .filter((m): m is ModelPricing => Boolean(m));

    return {
      keys,
      models,
      add,
      remove,
      toggle,
      clear,
      has: (key: string) => keys.includes(key),
      isFull: keys.length >= MAX_TRAY,
    };
  }, [keys, add, remove, toggle, clear]);

  return <CompareTrayContext.Provider value={value}>{children}</CompareTrayContext.Provider>;
}

/** Falls back to an inert tray outside the provider rather than throwing. */
export function useCompareTray(): CompareTrayValue {
  const ctx = useContext(CompareTrayContext);
  if (ctx) return ctx;
  return {
    keys: [],
    models: [],
    add: () => {},
    remove: () => {},
    toggle: () => {},
    clear: () => {},
    has: () => false,
    isFull: false,
  };
}

export { MAX_TRAY };

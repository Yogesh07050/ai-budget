"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { MODEL_PRICING, modelSlug, modelKey, blendedPricePerMillion } from "@/lib/pricing/models";
import { CompareToggle } from "@/components/pricing/CompareTray";
import { formatCompactNumber } from "@/lib/utils/format";
import type { ModelPricing } from "@/lib/types";

type SortKey = "name" | "input" | "output" | "blended" | "context";

const TIER_LABELS: Record<ModelPricing["tier"], string> = {
  frontier: "Frontier",
  balanced: "Balanced",
  economy: "Economy",
};

/**
 * The full model pricing database, sortable and filterable.
 *
 * This is the reference page the rest of the site links into — every model
 * here also has its own landing page, and every pair can be compared.
 */
export function PricingTable() {
  const { format } = useCurrency();
  const [query, setQuery] = useState("");
  const [tier, setTier] = useState<"all" | ModelPricing["tier"]>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("blended");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();

    const filtered = MODEL_PRICING.filter((m) => {
      if (verifiedOnly && !m.verified) return false;
      if (tier !== "all" && m.tier !== tier) return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.providerName.toLowerCase().includes(q) ||
        m.model.toLowerCase().includes(q)
      );
    });

    return filtered.slice().sort((a, b) => {
      switch (sort) {
        case "name":
          return a.displayName.localeCompare(b.displayName);
        case "input":
          return a.inputPricePerMillionTokens - b.inputPricePerMillionTokens;
        case "output":
          return a.outputPricePerMillionTokens - b.outputPricePerMillionTokens;
        case "context":
          return b.contextWindowTokens - a.contextWindowTokens;
        default:
          return blendedPricePerMillion(a) - blendedPricePerMillion(b);
      }
    });
  }, [query, tier, verifiedOnly, sort]);

  return (
    <div className="space-y-4">
      {/* Filters sit in one row above the table. */}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex-1 min-w-[200px]">
          <span className="mb-1.5 block text-sm font-medium text-foreground">Search</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Model or provider…"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-accent"
          />
        </label>

        <label>
          <span className="mb-1.5 block text-sm font-medium text-foreground">Tier</span>
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value as typeof tier)}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
          >
            <option value="all">All tiers</option>
            <option value="frontier">Frontier</option>
            <option value="balanced">Balanced</option>
            <option value="economy">Economy</option>
          </select>
        </label>

        <label>
          <span className="mb-1.5 block text-sm font-medium text-foreground">Sort by</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
          >
            <option value="blended">Blended price</option>
            <option value="input">Input price</option>
            <option value="output">Output price</option>
            <option value="context">Context window</option>
            <option value="name">Name</option>
          </select>
        </label>

        <label className="flex items-center gap-2 pb-2.5 text-sm text-foreground">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-[var(--color-accent)]"
          />
          Verified prices only
        </label>
      </div>

      <p className="text-sm text-muted-foreground">
        Showing {rows.length} of {MODEL_PRICING.length} models.
      </p>

      <DataTable
        rows={rows}
        rowKey={(m) => `${m.provider}-${m.model}`}
        caption="LLM pricing by model"
        emptyMessage="No models match those filters."
        columns={[
          {
            key: "model",
            label: "Model",
            primary: true,
            render: (m) => (
              <>
                <Link
                  href={`/models/${modelSlug(m)}`}
                  className="font-medium text-foreground hover:text-accent hover:underline"
                >
                  {m.displayName}
                </Link>
                <span className="block text-xs font-normal text-muted-foreground">
                  {m.providerName}
                  {!m.verified && " · unverified"}
                  {m.openWeights && " · open weights"}
                </span>
              </>
            ),
          },
          {
            key: "input",
            label: "Input / 1M",
            align: "right",
            render: (m) => format(m.inputPricePerMillionTokens),
          },
          {
            key: "output",
            label: "Output / 1M",
            align: "right",
            render: (m) => format(m.outputPricePerMillionTokens),
          },
          {
            key: "cached",
            label: "Cached in",
            align: "right",
            render: (m) =>
              m.cachedInputPricePerMillionTokens !== undefined
                ? format(m.cachedInputPricePerMillionTokens)
                : "—",
          },
          {
            key: "context",
            label: "Context",
            align: "right",
            render: (m) => formatCompactNumber(m.contextWindowTokens),
          },
          {
            key: "tier",
            label: "Tier",
            render: (m) => <Badge>{TIER_LABELS[m.tier]}</Badge>,
          },
          {
            key: "compare",
            label: "Compare",
            render: (m) => <CompareToggle modelKey={modelKey(m)} label={m.displayName} />,
          },
        ]}
      />
    </div>
  );
}

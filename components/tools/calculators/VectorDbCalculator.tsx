"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SliderInput } from "@/components/ui/SliderInput";
import { SelectInput } from "@/components/ui/SelectInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { RankBarChart } from "@/components/ui/charts/RankBarChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { calculateVectorStorage, compareVectorDbs } from "@/lib/calculations/vector-db";
import { INFRA_PRICING_DISCLAIMER } from "@/lib/pricing/infrastructure";
import { formatBytes, formatCompactNumber } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = {
  vectors: 1_000_000,
  dims: 1536,
  queries: 1_000_000,
  precision: "4",
  replicas: 1,
};

const PRECISION_OPTIONS = [
  { value: "4", label: "float32 — 4 bytes/dim (default)" },
  { value: "2", label: "float16 — 2 bytes/dim" },
  { value: "1", label: "int8 quantized — 1 byte/dim" },
];

const DIMENSION_PRESETS = [384, 768, 1024, 1536, 3072];

export function VectorDbCalculator() {
  const { format } = useCurrency();
  const [vectors, setVectors] = useState(DEFAULTS.vectors);
  const [dims, setDims] = useState(DEFAULTS.dims);
  const [queries, setQueries] = useState(DEFAULTS.queries);
  const [precision, setPrecision] = useState(DEFAULTS.precision);
  const [replicas, setReplicas] = useState(DEFAULTS.replicas);

  useEffect(() => {
    trackToolView("vector-database-cost-calculator");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setVectors(d.vectors);
    setDims(d.dims);
    setQueries(d.queries);
    setPrecision(d.precision);
    setReplicas(d.replicas);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({ vectors, dims, queries, precision, replicas }),
    [vectors, dims, queries, precision, replicas]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const storage = useMemo(
    () =>
      calculateVectorStorage({
        vectorCount: vectors,
        dimensions: dims,
        bytesPerDimension: Number(precision),
        replicas,
        metadataBytesPerVector: 512,
      }),
    [vectors, dims, precision, replicas]
  );

  const comparison = useMemo(
    () => compareVectorDbs({ vectorCount: vectors, dimensions: dims, queriesPerMonth: queries }),
    [vectors, dims, queries]
  );

  useEffect(() => {
    trackToolCalculation("vector-database-cost-calculator");
  }, [comparison]);

  const cheapest = comparison[0];

  return (
    <Card>
      <div className="space-y-6">
        <SliderInput
          id="vdb-vectors"
          label="Number of vectors"
          value={vectors}
          onChange={setVectors}
          min={1000}
          max={1_000_000_000}
          logarithmic
          displayValue={formatCompactNumber(vectors)}
          helpText="One vector per chunk — use the RAG Chunk Calculator if you only know document counts."
        />

        <div>
          <span className="mb-2 block text-sm font-medium text-foreground">Embedding dimensions</span>
          <div className="flex flex-wrap gap-2">
            {DIMENSION_PRESETS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDims(d)}
                aria-pressed={dims === d}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  dims === d
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted-foreground hover:border-accent/40 hover:text-foreground"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <SelectInput
            id="vdb-precision"
            label="Storage precision"
            value={precision}
            onChange={setPrecision}
            options={PRECISION_OPTIONS}
            helpText="int8 quantization cuts storage ~4× with modest recall loss."
          />
          <SliderInput
            id="vdb-replicas"
            label="Replicas"
            value={replicas}
            onChange={setReplicas}
            min={1}
            max={5}
            displayValue={`${replicas}×`}
          />
        </div>

        <SliderInput
          id="vdb-queries"
          label="Queries per month"
          value={queries}
          onChange={setQueries}
          min={1000}
          max={1_000_000_000}
          logarithmic
          displayValue={formatCompactNumber(queries)}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
            <div className="text-xs font-medium uppercase tracking-wide text-accent">
              Index size
            </div>
            <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
              {formatBytes(storage.totalBytes)}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              {formatBytes(storage.bytesPerVector)} per vector, including index and metadata
            </div>
          </div>
          {cheapest && (
            <div className="rounded-lg border border-border bg-muted p-5">
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Cheapest option
              </div>
              <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
                {format(cheapest.totalMonthlyUsd)}
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                {cheapest.db.name} per month
              </div>
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Monthly cost by vendor</h3>
          <RankBarChart
            items={comparison.map((row) => ({
              label: row.db.name,
              sublabel: row.db.model,
              valueUsd: row.totalMonthlyUsd,
              highlighted: row.db.id === cheapest?.db.id,
            }))}
            format={(usd) => format(usd)}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="py-2 pr-4 font-medium">Vendor</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Base</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Storage</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Queries</th>
                <th scope="col" className="py-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row.db.id} className="border-b border-border/60">
                  <th scope="row" className="py-2 pr-4 text-left font-normal">
                    <span className="text-foreground">{row.db.name}</span>
                    {row.db.freeTier && (
                      <span className="block text-xs text-muted-foreground">
                        Free tier: {row.db.freeTier}
                      </span>
                    )}
                  </th>
                  <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                    {format(row.baseCostUsd)}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                    {format(row.storageCostUsd)}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                    {format(row.queryCostUsd)}
                  </td>
                  <td className="py-2 text-right font-semibold tabular-nums text-foreground">
                    {format(row.totalMonthlyUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {storage.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <InfoBox tone="info">{INFRA_PRICING_DISCLAIMER}</InfoBox>

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="vector-database-cost-calculator" />
        </div>
      </div>
    </Card>
  );
}

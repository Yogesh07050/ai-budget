"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { NumberInput } from "@/components/ui/NumberInput";
import { SelectInput } from "@/components/ui/SelectInput";
import { ResultGrid } from "@/components/ui/ResultGrid";
import { CopyButton } from "@/components/ui/CopyButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { InfoBox } from "@/components/ui/InfoBox";
import { validateNumberInput } from "@/lib/validation/number";
import { calculateEmbeddingCost } from "@/lib/calculations/embedding";
import { EMBEDDING_MODEL_PRICING, PRICING_DISCLAIMER } from "@/lib/pricing/models";
import { formatNumber, formatUSD } from "@/lib/utils/format";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { trackToolCalculation, trackToolView, trackCopyResult } from "@/lib/analytics";

const DEFAULTS = { documents: "1000", avgTokens: "500", reindexes: "1" };

export function EmbeddingCostCalculator() {
  const { format } = useCurrency();
  const [modelKey, setModelKey] = useState(
    `${EMBEDDING_MODEL_PRICING[0].provider}:${EMBEDDING_MODEL_PRICING[0].model}`
  );
  const [documents, setDocuments] = useState(DEFAULTS.documents);
  const [avgTokens, setAvgTokens] = useState(DEFAULTS.avgTokens);
  const [reindexes, setReindexes] = useState(DEFAULTS.reindexes);

  useEffect(() => {
    trackToolView("embedding-cost-calculator");
  }, []);

  const pricing = useMemo(
    () =>
      EMBEDDING_MODEL_PRICING.find((m) => `${m.provider}:${m.model}` === modelKey) ??
      EMBEDDING_MODEL_PRICING[0],
    [modelKey]
  );

  const documentsV = validateNumberInput(documents, "Number of documents", { allowZero: false });
  const avgTokensV = validateNumberInput(avgTokens, "Average tokens/document", { allowZero: false });
  const reindexesV = validateNumberInput(reindexes, "Re-index frequency", { allowZero: true, min: 0 });

  const hasError = Boolean(documentsV.error || avgTokensV.error || reindexesV.error);

  const result = useMemo(() => {
    if (hasError) return null;
    return calculateEmbeddingCost({
      documents: documentsV.value,
      avgTokensPerDocument: avgTokensV.value,
      reindexesPerMonth: reindexesV.value,
      pricing,
    });
  }, [hasError, documentsV.value, avgTokensV.value, reindexesV.value, pricing]);

  useEffect(() => {
    if (result) trackToolCalculation("embedding-cost-calculator");
  }, [result]);

  function reset() {
    setDocuments(DEFAULTS.documents);
    setAvgTokens(DEFAULTS.avgTokens);
    setReindexes(DEFAULTS.reindexes);
  }

  return (
    <Card>
      <div className="space-y-5">
        <SelectInput
          id="embedding-model"
          label="Embedding model"
          value={modelKey}
          onChange={setModelKey}
          options={EMBEDDING_MODEL_PRICING.map((m) => ({
            value: `${m.provider}:${m.model}`,
            label: `${m.providerName} — ${m.displayName}`,
          }))}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <NumberInput
            id="embedding-documents"
            label="Number of documents"
            value={documents}
            onChange={setDocuments}
            min={1}
            error={documentsV.error}
          />
          <NumberInput
            id="embedding-avg-tokens"
            label="Average tokens / document"
            value={avgTokens}
            onChange={setAvgTokens}
            min={1}
            error={avgTokensV.error}
          />
          <NumberInput
            id="embedding-reindexes"
            label="Re-indexes / month"
            value={reindexes}
            onChange={setReindexes}
            min={0}
            helpText="0 = index once, no monthly re-indexing"
            error={reindexesV.error}
          />
        </div>

        {result ? (
          <ResultGrid
            items={[
              { label: "Total tokens", value: formatNumber(result.totalTokens) },
              { label: "Estimated embeddings", value: formatNumber(result.estimatedEmbeddings) },
              { label: "Estimated cost", value: format(result.estimatedCost), emphasis: true },
              { label: "Cost / document", value: format(result.costPerDocument) },
            ]}
          />
        ) : (
          <InfoBox tone="error">Fix the errors above to see a cost estimate.</InfoBox>
        )}

        <InfoBox tone="warning">
          {PRICING_DISCLAIMER} Source rate: {formatUSD(pricing.pricePerMillionTokens, { maximumFractionDigits: 3 })} per 1M
          tokens, verified {pricing.lastUpdated} against{" "}
          <a href={pricing.source} target="_blank" rel="noreferrer" className="underline">
            the provider&apos;s pricing page
          </a>
          .
        </InfoBox>

        <div className="flex gap-3">
          <CopyButton
            getText={() => (result ? `Estimated embedding cost: ${format(result.estimatedCost)}` : "")}
            onCopy={() => trackCopyResult("embedding-cost-calculator")}
          />
          <ResetButton onClick={reset} />
        </div>
      </div>
    </Card>
  );
}

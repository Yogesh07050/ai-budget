"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { NumberInput } from "@/components/ui/NumberInput";
import { ResultGrid } from "@/components/ui/ResultGrid";
import { CopyButton } from "@/components/ui/CopyButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { WarningBox } from "@/components/ui/InfoBox";
import { validateNumberInput } from "@/lib/validation/number";
import { calculateRagChunks } from "@/lib/calculations/rag";
import { formatNumber, formatPercentage } from "@/lib/utils/format";
import { trackToolCalculation, trackToolView, trackCopyResult } from "@/lib/analytics";

const DEFAULTS = { totalTokens: "50000", chunkSize: "500", chunkOverlap: "50" };

export function RagChunkCalculator() {
  const [totalTokens, setTotalTokens] = useState(DEFAULTS.totalTokens);
  const [chunkSize, setChunkSize] = useState(DEFAULTS.chunkSize);
  const [chunkOverlap, setChunkOverlap] = useState(DEFAULTS.chunkOverlap);

  useEffect(() => {
    trackToolView("rag-chunk-calculator");
  }, []);

  const totalTokensV = validateNumberInput(totalTokens, "Total document tokens", { allowZero: false });
  const chunkSizeV = validateNumberInput(chunkSize, "Chunk size", { allowZero: false });
  const chunkOverlapV = validateNumberInput(chunkOverlap, "Chunk overlap", { allowZero: true, min: 0 });

  const hasError = Boolean(totalTokensV.error || chunkSizeV.error || chunkOverlapV.error);

  const result = useMemo(() => {
    if (hasError) return null;
    return calculateRagChunks({
      totalTokens: totalTokensV.value,
      chunkSize: chunkSizeV.value,
      chunkOverlap: chunkOverlapV.value,
    });
  }, [hasError, totalTokensV.value, chunkSizeV.value, chunkOverlapV.value]);

  useEffect(() => {
    if (result) trackToolCalculation("rag-chunk-calculator");
  }, [result]);

  function reset() {
    setTotalTokens(DEFAULTS.totalTokens);
    setChunkSize(DEFAULTS.chunkSize);
    setChunkOverlap(DEFAULTS.chunkOverlap);
  }

  return (
    <Card>
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <NumberInput
            id="rag-total-tokens"
            label="Total document tokens"
            value={totalTokens}
            onChange={setTotalTokens}
            min={1}
            error={totalTokensV.error}
          />
          <NumberInput
            id="rag-chunk-size"
            label="Chunk size (tokens)"
            value={chunkSize}
            onChange={setChunkSize}
            min={1}
            error={chunkSizeV.error}
          />
          <NumberInput
            id="rag-chunk-overlap"
            label="Chunk overlap (tokens)"
            value={chunkOverlap}
            onChange={setChunkOverlap}
            min={0}
            error={chunkOverlapV.error}
          />
        </div>

        {result && result.warnings.length === 0 && (
          <ResultGrid
            items={[
              { label: "Effective chunk size", value: formatNumber(result.effectiveChunkSize) },
              { label: "Estimated chunks", value: formatNumber(result.estimatedChunks), emphasis: true },
              { label: "Overlap percentage", value: formatPercentage(result.overlapPercentage) },
              { label: "Estimated embeddings", value: formatNumber(result.estimatedEmbeddingCount) },
            ]}
          />
        )}

        {result?.warnings.map((warning) => (
          <WarningBox key={warning}>{warning}</WarningBox>
        ))}

        <div className="flex gap-3">
          <CopyButton
            getText={() => (result ? `Estimated chunks: ${formatNumber(result.estimatedChunks)}` : "")}
            onCopy={() => trackCopyResult("rag-chunk-calculator")}
          />
          <ResetButton onClick={reset} />
        </div>
      </div>
    </Card>
  );
}

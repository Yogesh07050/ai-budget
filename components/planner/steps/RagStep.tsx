"use client";

import { useMemo } from "react";
import type { PlannerState } from "@/lib/planner/types";
import { PlannerNumberField } from "@/components/planner/PlannerNumberField";
import { SelectInput } from "@/components/ui/SelectInput";
import { InfoBox, WarningBox } from "@/components/ui/InfoBox";
import { EMBEDDING_MODEL_PRICING } from "@/lib/pricing/models";
import { calculateRagChunks } from "@/lib/calculations/rag";
import { formatNumber } from "@/lib/utils/format";

interface RagStepProps {
  state: PlannerState;
  onChange: (updater: (state: PlannerState) => PlannerState) => void;
}

export function RagStep({ state, onChange }: RagStepProps) {
  const { rag } = state;

  function setRag(patch: Partial<PlannerState["rag"]>) {
    onChange((prev) => ({ ...prev, rag: { ...prev.rag, ...patch } }));
  }

  const totalDocumentTokens = rag.documents * rag.avgTokensPerDocument;
  const chunkPreview = useMemo(
    () =>
      calculateRagChunks({
        totalTokens: rag.avgTokensPerDocument,
        chunkSize: rag.chunkSize,
        chunkOverlap: rag.chunkOverlap,
      }),
    [rag.avgTokensPerDocument, rag.chunkSize, rag.chunkOverlap]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">Retrieval (RAG)</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          These numbers drive embedding cost and how many extra tokens each query sends to the
          model.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <PlannerNumberField
          id="rag-documents"
          label="Number of documents"
          value={rag.documents}
          onChange={(v) => setRag({ documents: v })}
          min={0}
          allowZero
        />
        <PlannerNumberField
          id="rag-avg-tokens"
          label="Avg. tokens / document"
          value={rag.avgTokensPerDocument}
          onChange={(v) => setRag({ avgTokensPerDocument: v })}
          min={0}
          allowZero
        />
        <PlannerNumberField
          id="rag-chunk-size"
          label="Chunk size (tokens)"
          value={rag.chunkSize}
          onChange={(v) => setRag({ chunkSize: v })}
          min={1}
        />
        <PlannerNumberField
          id="rag-chunk-overlap"
          label="Chunk overlap (tokens)"
          value={rag.chunkOverlap}
          onChange={(v) => setRag({ chunkOverlap: v })}
          min={0}
          allowZero
        />
        <PlannerNumberField
          id="rag-retrieved"
          label="Retrieved chunks / query"
          value={rag.retrievedChunksPerQuery}
          onChange={(v) => setRag({ retrievedChunksPerQuery: v })}
          min={0}
          allowZero
        />
        <PlannerNumberField
          id="rag-reindex"
          label="Re-indexes / month"
          value={rag.reindexesPerMonth}
          onChange={(v) => setRag({ reindexesPerMonth: v })}
          min={0}
          allowZero
          helpText="0 = index once, no monthly re-indexing"
        />
      </div>

      <SelectInput
        id="rag-embedding-model"
        label="Embedding model"
        value={`${rag.embeddingProvider}:${rag.embeddingModel}`}
        onChange={(key) => {
          const [embeddingProvider, embeddingModel] = key.split(":");
          setRag({ embeddingProvider, embeddingModel });
        }}
        options={EMBEDDING_MODEL_PRICING.map((m) => ({
          value: `${m.provider}:${m.model}`,
          label: `${m.providerName} — ${m.displayName}`,
        }))}
      />

      {chunkPreview.warnings.length > 0 ? (
        chunkPreview.warnings.map((w) => <WarningBox key={w}>{w}</WarningBox>)
      ) : (
        <InfoBox tone="info">
          ≈ {formatNumber(chunkPreview.estimatedChunks)} chunks per document,{" "}
          {formatNumber(totalDocumentTokens)} total document tokens to embed.
        </InfoBox>
      )}
    </div>
  );
}

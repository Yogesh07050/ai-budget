"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SelectInput } from "@/components/ui/SelectInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { ExportButtons } from "@/components/ui/ExportButtons";
import { BreakdownChart } from "@/components/ui/charts/BreakdownChart";
import { LineChart } from "@/components/ui/charts/LineChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { calculateRagCost } from "@/lib/calculations/rag-cost";
import {
  MODEL_PRICING,
  EMBEDDING_MODEL_PRICING,
  findModelByKey,
  findEmbeddingPricing,
  modelKey,
} from "@/lib/pricing/models";
import { VECTOR_DB_PRICING } from "@/lib/pricing/infrastructure";
import { formatCompactNumber, formatNumber, formatPercentage } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = {
  docs: 10_000,
  docTokens: 1200,
  chunkSize: 512,
  overlap: 64,
  reindex: 1,
  embedding: "openai:text-embedding-3-small",
  retrieved: 4,
  queries: 100_000,
  overhead: 400,
  output: 400,
  llm: "openai:gpt-4o-mini",
  vectorDb: "pgvector",
};

export function RagCostCalculator() {
  const { format } = useCurrency();
  const [docs, setDocs] = useState(DEFAULTS.docs);
  const [docTokens, setDocTokens] = useState(DEFAULTS.docTokens);
  const [chunkSize, setChunkSize] = useState(DEFAULTS.chunkSize);
  const [overlap, setOverlap] = useState(DEFAULTS.overlap);
  const [reindex, setReindex] = useState(DEFAULTS.reindex);
  const [embedding, setEmbedding] = useState(DEFAULTS.embedding);
  const [retrieved, setRetrieved] = useState(DEFAULTS.retrieved);
  const [queries, setQueries] = useState(DEFAULTS.queries);
  const [overhead, setOverhead] = useState(DEFAULTS.overhead);
  const [output, setOutput] = useState(DEFAULTS.output);
  const [llm, setLlm] = useState(DEFAULTS.llm);
  const [vectorDb, setVectorDb] = useState(DEFAULTS.vectorDb);

  useEffect(() => {
    trackToolView("rag-cost-calculator");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setDocs(d.docs);
    setDocTokens(d.docTokens);
    setChunkSize(d.chunkSize);
    setOverlap(d.overlap);
    setReindex(d.reindex);
    setEmbedding(d.embedding);
    setRetrieved(d.retrieved);
    setQueries(d.queries);
    setOverhead(d.overhead);
    setOutput(d.output);
    setLlm(d.llm);
    setVectorDb(d.vectorDb);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({
      docs,
      docTokens,
      chunkSize,
      overlap,
      reindex,
      embedding,
      retrieved,
      queries,
      overhead,
      output,
      llm,
      vectorDb,
    }),
    [docs, docTokens, chunkSize, overlap, reindex, embedding, retrieved, queries, overhead, output, llm, vectorDb]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const [embProvider, embModel] = embedding.split(":");
  const embeddingPricing =
    findEmbeddingPricing(embProvider, embModel) ?? EMBEDDING_MODEL_PRICING[0];
  const llmPricing = findModelByKey(llm) ?? MODEL_PRICING[0];

  const input = useMemo(
    () => ({
      documents: docs,
      avgTokensPerDocument: docTokens,
      chunkSize,
      chunkOverlap: overlap,
      reindexesPerMonth: reindex,
      embeddingPricing,
      retrievedChunksPerQuery: retrieved,
      queriesPerMonth: queries,
      promptOverheadTokens: overhead,
      outputTokensPerQuery: output,
      llmPricing,
      vectorDbId: vectorDb || null,
    }),
    [docs, docTokens, chunkSize, overlap, reindex, embeddingPricing, retrieved, queries, overhead, output, llmPricing, vectorDb]
  );

  const result = useMemo(() => calculateRagCost(input), [input]);

  useEffect(() => {
    trackToolCalculation("rag-cost-calculator");
  }, [result]);

  // How the bill behaves as traffic grows — indexing and storage are flat,
  // querying is linear, so the crossover is the point worth seeing.
  const scaleCurve = useMemo(() => {
    const labels: string[] = [];
    const total: number[] = [];
    const fixed: number[] = [];
    const steps = 10;
    const max = Math.max(queries * 2, 10_000);

    for (let i = 0; i <= steps; i += 1) {
      const q = (max / steps) * i;
      const r = calculateRagCost({ ...input, queriesPerMonth: q });
      labels.push(formatCompactNumber(q));
      total.push(r.totalMonthlyUsd);
      fixed.push(r.indexingCostUsd + r.storageCostUsd);
    }
    return { labels, total, fixed };
  }, [input, queries]);

  function reset() {
    setDocs(DEFAULTS.docs);
    setDocTokens(DEFAULTS.docTokens);
    setChunkSize(DEFAULTS.chunkSize);
    setOverlap(DEFAULTS.overlap);
    setReindex(DEFAULTS.reindex);
    setEmbedding(DEFAULTS.embedding);
    setRetrieved(DEFAULTS.retrieved);
    setQueries(DEFAULTS.queries);
    setOverhead(DEFAULTS.overhead);
    setOutput(DEFAULTS.output);
    setLlm(DEFAULTS.llm);
    setVectorDb(DEFAULTS.vectorDb);
  }

  return (
    <Card>
      <div className="space-y-6">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Your document corpus</h3>
          <div className="mt-4 space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <SliderInput
                id="rag-docs"
                label="Documents"
                value={docs}
                onChange={setDocs}
                min={100}
                max={10_000_000}
                logarithmic
                displayValue={formatCompactNumber(docs)}
              />
              <SliderInput
                id="rag-doc-tokens"
                label="Avg tokens per document"
                value={docTokens}
                onChange={setDocTokens}
                min={100}
                max={100_000}
                logarithmic
                displayValue={formatNumber(docTokens)}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <SliderInput
                id="rag-chunk"
                label="Chunk size"
                value={chunkSize}
                onChange={setChunkSize}
                min={64}
                max={4096}
                step={32}
                displayValue={`${chunkSize} tokens`}
              />
              <SliderInput
                id="rag-overlap"
                label="Chunk overlap"
                value={overlap}
                onChange={setOverlap}
                min={0}
                max={512}
                step={8}
                displayValue={`${overlap} tokens`}
              />
              <SliderInput
                id="rag-reindex"
                label="Re-indexes / month"
                value={reindex}
                onChange={setReindex}
                min={0}
                max={30}
                displayValue={reindex === 0 ? "One-off only" : `${reindex}×`}
              />
            </div>

            <SelectInput
              id="rag-embedding"
              label="Embedding model"
              value={embedding}
              onChange={setEmbedding}
              options={EMBEDDING_MODEL_PRICING.map((e) => ({
                value: `${e.provider}:${e.model}`,
                label: `${e.providerName} — ${e.displayName} ($${e.pricePerMillionTokens}/1M, ${e.dimensions}d)`,
              }))}
            />
          </div>
        </div>

        <hr className="border-border" />

        <div>
          <h3 className="text-sm font-semibold text-foreground">Retrieval and answering</h3>
          <div className="mt-4 space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <SliderInput
                id="rag-retrieved"
                label="Chunks retrieved per query"
                value={retrieved}
                onChange={setRetrieved}
                min={1}
                max={20}
                displayValue={`${retrieved} chunks`}
                helpText="These ride along in every prompt — the biggest lever on this page."
              />
              <SliderInput
                id="rag-queries"
                label="Queries per month"
                value={queries}
                onChange={setQueries}
                min={1000}
                max={100_000_000}
                logarithmic
                displayValue={formatCompactNumber(queries)}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <SliderInput
                id="rag-overhead"
                label="Instruction / question tokens"
                value={overhead}
                onChange={setOverhead}
                min={0}
                max={20_000}
                step={50}
                displayValue={formatNumber(overhead)}
              />
              <SliderInput
                id="rag-output"
                label="Answer tokens"
                value={output}
                onChange={setOutput}
                min={0}
                max={8000}
                step={50}
                displayValue={formatNumber(output)}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <SelectInput
                id="rag-llm"
                label="Answering model"
                value={llm}
                onChange={setLlm}
                options={MODEL_PRICING.map((m) => ({
                  value: modelKey(m),
                  label: `${m.providerName} — ${m.displayName}${m.verified ? "" : " (unverified)"}`,
                }))}
              />
              <SelectInput
                id="rag-vectordb"
                label="Vector database"
                value={vectorDb}
                onChange={setVectorDb}
                options={[
                  ...VECTOR_DB_PRICING.map((db) => ({ value: db.id, label: db.name })),
                  { value: "", label: "Exclude storage" },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-accent">
            Estimated monthly RAG cost
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
            {format(result.totalMonthlyUsd)}
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            {format(result.costPerQueryUsd)} per question ·{" "}
            {formatCompactNumber(result.chunks)} chunks indexed ·{" "}
            {formatNumber(result.inputTokensPerQuery)} prompt tokens per query
          </div>
        </div>

        <BreakdownChart
          title="Where a RAG bill goes"
          items={[
            { label: "Answering queries (LLM)", valueUsd: result.queryCostUsd },
            { label: "Vector database", valueUsd: result.storageCostUsd },
            { label: "Embedding / indexing", valueUsd: result.indexingCostUsd },
          ]}
          format={(usd) => format(usd)}
        />

        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">Cost as traffic grows</h3>
          <p className="mb-3 text-sm text-muted-foreground">
            Indexing and storage are close to fixed. Answering questions is linear, so past a
            modest volume it is the only line that matters.
          </p>
          <LineChart
            series={[
              { name: "Total monthly cost", values: scaleCurve.total },
              { name: "Indexing + storage only", values: scaleCurve.fixed },
            ]}
            xLabels={scaleCurve.labels}
            format={(v) => format(v)}
            xAxisLabel="Queries / month"
          />
        </div>

        <InfoBox tone={result.querySharePercentage > 70 ? "warning" : "info"}>
          {formatPercentage(result.querySharePercentage)} of this bill is spent answering
          questions rather than building or storing the index.
          {result.querySharePercentage > 70
            ? " Corpus size is not your problem — retrieved chunks and the answering model are."
            : " Indexing and storage still carry real weight at this traffic level."}
        </InfoBox>

        {result.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="rag-cost-calculator" />
          <ResetButton onClick={reset} />
        </div>

        <ExportButtons
          tool="rag-cost-calculator"
          filename="rag-cost-estimate"
          summary={`RAG cost estimate: ${format(result.totalMonthlyUsd)}/month for ${formatCompactNumber(queries)} queries over ${formatCompactNumber(docs)} documents`}
          rows={[
            { Component: "Embedding / indexing", "Monthly cost": format(result.indexingCostUsd) },
            { Component: "Vector database", "Monthly cost": format(result.storageCostUsd) },
            { Component: "Answering queries", "Monthly cost": format(result.queryCostUsd) },
            { Component: "Total", "Monthly cost": format(result.totalMonthlyUsd) },
            { Component: "Cost per question", "Monthly cost": format(result.costPerQueryUsd) },
          ]}
        />
      </div>
    </Card>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { NumberInput } from "@/components/ui/NumberInput";
import { SelectInput } from "@/components/ui/SelectInput";
import { ResultGrid } from "@/components/ui/ResultGrid";
import { CopyButton } from "@/components/ui/CopyButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { LinkButton } from "@/components/ui/Button";
import { InfoBox, WarningBox } from "@/components/ui/InfoBox";
import { validateNumberInput } from "@/lib/validation/number";
import { calculateProjectCost, type AppType } from "@/lib/calculations/project-cost";
import { MODEL_PRICING, EMBEDDING_MODEL_PRICING, PRICING_DISCLAIMER } from "@/lib/pricing/models";
import { formatNumber } from "@/lib/utils/format";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { trackToolCalculation, trackToolView, trackCopyResult } from "@/lib/analytics";

const APP_TYPES: { value: AppType; label: string }[] = [
  { value: "chatbot", label: "AI Chatbot" },
  { value: "rag-chatbot", label: "RAG Chatbot" },
  { value: "document-qa", label: "Document Q&A" },
  { value: "summarizer", label: "AI Summarizer" },
  { value: "content-generator", label: "AI Content Generator" },
  { value: "agent", label: "AI Agent" },
  { value: "classification", label: "Classification System" },
  { value: "custom", label: "Custom AI Application" },
];

const RAG_DEFAULT_TYPES: AppType[] = ["rag-chatbot", "document-qa"];

const DEFAULTS = {
  monthlyUsers: "1000",
  requestsPerUser: "20",
  avgInputTokens: "300",
  avgOutputTokens: "300",
  documents: "5000",
  avgTokensPerDoc: "500",
  chunkSize: "500",
  chunkOverlap: "50",
  retrievedChunks: "4",
  reindexes: "1",
  vectorDb: "20",
  storage: "5",
  caching: "5",
  hosting: "25",
  other: "5",
};

export function AiProjectCostCalculator() {
  const { format } = useCurrency();
  const [appType, setAppType] = useState<AppType>("rag-chatbot");
  const [monthlyUsers, setMonthlyUsers] = useState(DEFAULTS.monthlyUsers);
  const [requestsPerUser, setRequestsPerUser] = useState(DEFAULTS.requestsPerUser);
  const [avgInputTokens, setAvgInputTokens] = useState(DEFAULTS.avgInputTokens);
  const [avgOutputTokens, setAvgOutputTokens] = useState(DEFAULTS.avgOutputTokens);

  const [documents, setDocuments] = useState(DEFAULTS.documents);
  const [avgTokensPerDoc, setAvgTokensPerDoc] = useState(DEFAULTS.avgTokensPerDoc);
  const [chunkSize, setChunkSize] = useState(DEFAULTS.chunkSize);
  const [chunkOverlap, setChunkOverlap] = useState(DEFAULTS.chunkOverlap);
  const [retrievedChunks, setRetrievedChunks] = useState(DEFAULTS.retrievedChunks);
  const [reindexes, setReindexes] = useState(DEFAULTS.reindexes);

  const [llmModelKey, setLlmModelKey] = useState(`${MODEL_PRICING[0].provider}:${MODEL_PRICING[0].model}`);
  const [embeddingModelKey, setEmbeddingModelKey] = useState(
    `${EMBEDDING_MODEL_PRICING[0].provider}:${EMBEDDING_MODEL_PRICING[0].model}`
  );
  const [vectorDb, setVectorDb] = useState(DEFAULTS.vectorDb);
  const [storage, setStorage] = useState(DEFAULTS.storage);
  const [caching, setCaching] = useState(DEFAULTS.caching);
  const [hosting, setHosting] = useState(DEFAULTS.hosting);
  const [other, setOther] = useState(DEFAULTS.other);

  useEffect(() => {
    trackToolView("ai-project-cost-calculator");
  }, []);

  const ragEnabled = RAG_DEFAULT_TYPES.includes(appType);

  const llmPricing = useMemo(
    () => MODEL_PRICING.find((m) => `${m.provider}:${m.model}` === llmModelKey) ?? MODEL_PRICING[0],
    [llmModelKey]
  );
  const embeddingPricing = useMemo(
    () =>
      EMBEDDING_MODEL_PRICING.find((m) => `${m.provider}:${m.model}` === embeddingModelKey) ??
      EMBEDDING_MODEL_PRICING[0],
    [embeddingModelKey]
  );

  const fields = {
    monthlyUsers: validateNumberInput(monthlyUsers, "Monthly users", { allowZero: false }),
    requestsPerUser: validateNumberInput(requestsPerUser, "Requests/user/month", { allowZero: false }),
    avgInputTokens: validateNumberInput(avgInputTokens, "Average input tokens", { allowZero: true }),
    avgOutputTokens: validateNumberInput(avgOutputTokens, "Average output tokens", { allowZero: true }),
    documents: validateNumberInput(documents, "Number of documents", { allowZero: true }),
    avgTokensPerDoc: validateNumberInput(avgTokensPerDoc, "Average tokens/document", { allowZero: true }),
    chunkSize: validateNumberInput(chunkSize, "Chunk size", { allowZero: false }),
    chunkOverlap: validateNumberInput(chunkOverlap, "Chunk overlap", { allowZero: true, min: 0 }),
    retrievedChunks: validateNumberInput(retrievedChunks, "Retrieved chunks/query", { allowZero: true }),
    reindexes: validateNumberInput(reindexes, "Re-indexes/month", { allowZero: true, min: 0 }),
    vectorDb: validateNumberInput(vectorDb, "Vector database estimate", { allowZero: true }),
    storage: validateNumberInput(storage, "Storage estimate", { allowZero: true }),
    caching: validateNumberInput(caching, "Caching estimate", { allowZero: true }),
    hosting: validateNumberInput(hosting, "Hosting estimate", { allowZero: true }),
    other: validateNumberInput(other, "Other infrastructure estimate", { allowZero: true }),
  };

  const relevantFields = ragEnabled
    ? fields
    : {
        monthlyUsers: fields.monthlyUsers,
        requestsPerUser: fields.requestsPerUser,
        avgInputTokens: fields.avgInputTokens,
        avgOutputTokens: fields.avgOutputTokens,
        hosting: fields.hosting,
        other: fields.other,
      };

  const hasError = Object.values(relevantFields).some((f) => f.error);

  const result = useMemo(() => {
    if (hasError) return null;
    return calculateProjectCost({
      appType,
      monthlyUsers: fields.monthlyUsers.value,
      requestsPerUserPerMonth: fields.requestsPerUser.value,
      avgInputTokens: fields.avgInputTokens.value,
      avgOutputTokens: fields.avgOutputTokens.value,
      ragEnabled,
      rag: {
        documents: fields.documents.value,
        avgTokensPerDocument: fields.avgTokensPerDoc.value,
        chunkSize: fields.chunkSize.value,
        chunkOverlap: fields.chunkOverlap.value,
        retrievedChunksPerQuery: fields.retrievedChunks.value,
        reindexesPerMonth: fields.reindexes.value,
      },
      llmPricing,
      embeddingPricing,
      infrastructure: {
        vectorDbMonthlyEstimate: ragEnabled ? fields.vectorDb.value : 0,
        storageMonthlyEstimate: ragEnabled ? fields.storage.value : 0,
        cachingMonthlyEstimate: ragEnabled ? fields.caching.value : 0,
        hostingMonthlyEstimate: fields.hosting.value,
        otherMonthlyEstimate: fields.other.value,
      },
    });
  }, [
    hasError,
    appType,
    ragEnabled,
    llmPricing,
    embeddingPricing,
    fields.monthlyUsers.value,
    fields.requestsPerUser.value,
    fields.avgInputTokens.value,
    fields.avgOutputTokens.value,
    fields.documents.value,
    fields.avgTokensPerDoc.value,
    fields.chunkSize.value,
    fields.chunkOverlap.value,
    fields.retrievedChunks.value,
    fields.reindexes.value,
    fields.vectorDb.value,
    fields.storage.value,
    fields.caching.value,
    fields.hosting.value,
    fields.other.value,
  ]);

  useEffect(() => {
    if (result) trackToolCalculation("ai-project-cost-calculator");
  }, [result]);

  function reset() {
    setAppType("rag-chatbot");
    setMonthlyUsers(DEFAULTS.monthlyUsers);
    setRequestsPerUser(DEFAULTS.requestsPerUser);
    setAvgInputTokens(DEFAULTS.avgInputTokens);
    setAvgOutputTokens(DEFAULTS.avgOutputTokens);
    setDocuments(DEFAULTS.documents);
    setAvgTokensPerDoc(DEFAULTS.avgTokensPerDoc);
    setChunkSize(DEFAULTS.chunkSize);
    setChunkOverlap(DEFAULTS.chunkOverlap);
    setRetrievedChunks(DEFAULTS.retrievedChunks);
    setReindexes(DEFAULTS.reindexes);
    setVectorDb(DEFAULTS.vectorDb);
    setStorage(DEFAULTS.storage);
    setCaching(DEFAULTS.caching);
    setHosting(DEFAULTS.hosting);
    setOther(DEFAULTS.other);
  }

  return (
    <Card>
      <div className="space-y-8">
        <section className="space-y-5">
          <h3 className="text-sm font-semibold text-foreground">Application</h3>
          <SelectInput
            id="proj-app-type"
            label="Application type"
            value={appType}
            onChange={(v) => setAppType(v as AppType)}
            options={APP_TYPES}
            helpText={ragEnabled ? "RAG inputs below are included in the estimate." : "RAG inputs are hidden for this application type."}
          />
        </section>

        <section className="space-y-5">
          <h3 className="text-sm font-semibold text-foreground">Usage</h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <NumberInput id="proj-users" label="Monthly users" value={monthlyUsers} onChange={setMonthlyUsers} min={1} error={fields.monthlyUsers.error} />
            <NumberInput id="proj-requests" label="Requests / user / month" value={requestsPerUser} onChange={setRequestsPerUser} min={1} error={fields.requestsPerUser.error} />
            <NumberInput id="proj-input-tokens" label="Avg. input tokens / request" value={avgInputTokens} onChange={setAvgInputTokens} min={0} error={fields.avgInputTokens.error} />
            <NumberInput id="proj-output-tokens" label="Avg. output tokens / request" value={avgOutputTokens} onChange={setAvgOutputTokens} min={0} error={fields.avgOutputTokens.error} />
          </div>
        </section>

        {ragEnabled && (
          <section className="space-y-5">
            <h3 className="text-sm font-semibold text-foreground">RAG (optional)</h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <NumberInput id="proj-documents" label="Number of documents" value={documents} onChange={setDocuments} min={0} error={fields.documents.error} />
              <NumberInput id="proj-avg-doc-tokens" label="Avg. tokens / document" value={avgTokensPerDoc} onChange={setAvgTokensPerDoc} min={0} error={fields.avgTokensPerDoc.error} />
              <NumberInput id="proj-chunk-size" label="Chunk size (tokens)" value={chunkSize} onChange={setChunkSize} min={1} error={fields.chunkSize.error} />
              <NumberInput id="proj-chunk-overlap" label="Chunk overlap (tokens)" value={chunkOverlap} onChange={setChunkOverlap} min={0} error={fields.chunkOverlap.error} />
              <NumberInput id="proj-retrieved" label="Retrieved chunks / query" value={retrievedChunks} onChange={setRetrievedChunks} min={0} error={fields.retrievedChunks.error} />
              <NumberInput id="proj-reindexes" label="Re-indexes / month" value={reindexes} onChange={setReindexes} min={0} error={fields.reindexes.error} />
            </div>
          </section>
        )}

        <section className="space-y-5">
          <h3 className="text-sm font-semibold text-foreground">Model</h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <SelectInput
              id="proj-llm-model"
              label="LLM model"
              value={llmModelKey}
              onChange={setLlmModelKey}
              options={MODEL_PRICING.map((m) => ({ value: `${m.provider}:${m.model}`, label: `${m.providerName} — ${m.displayName}` }))}
            />
            {ragEnabled && (
              <SelectInput
                id="proj-embedding-model"
                label="Embedding model"
                value={embeddingModelKey}
                onChange={setEmbeddingModelKey}
                options={EMBEDDING_MODEL_PRICING.map((m) => ({ value: `${m.provider}:${m.model}`, label: `${m.providerName} — ${m.displayName}` }))}
              />
            )}
          </div>
        </section>

        <section className="space-y-5">
          <h3 className="text-sm font-semibold text-foreground">Infrastructure</h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {ragEnabled && (
              <>
                <NumberInput id="proj-vector-db" label="Vector database ($/month)" value={vectorDb} onChange={setVectorDb} min={0} error={fields.vectorDb.error} />
                <NumberInput id="proj-storage" label="Storage ($/month)" value={storage} onChange={setStorage} min={0} error={fields.storage.error} />
                <NumberInput id="proj-caching" label="Caching ($/month)" value={caching} onChange={setCaching} min={0} error={fields.caching.error} />
              </>
            )}
            <NumberInput id="proj-hosting" label="Application hosting ($/month)" value={hosting} onChange={setHosting} min={0} error={fields.hosting.error} />
            <NumberInput id="proj-other" label="Other infrastructure ($/month)" value={other} onChange={setOther} min={0} error={fields.other.error} />
          </div>
          <p className="text-xs text-muted-foreground">
            Enter your own estimates from the providers you plan to use — infrastructure pricing
            varies too much by vendor and region to assume a default.
          </p>
        </section>

        {result ? (
          <>
            <ResultGrid
              items={[
                { label: "Monthly requests", value: formatNumber(result.monthlyRequests) },
                { label: "Monthly input tokens", value: formatNumber(result.monthlyInputTokens) },
                { label: "Monthly output tokens", value: formatNumber(result.monthlyOutputTokens) },
                { label: "Embedding volume (tokens)", value: formatNumber(result.embeddingVolumeTokens) },
                { label: "LLM cost", value: format(result.llmCost) },
                { label: "Embedding cost", value: format(result.embeddingCost) },
                { label: "Infrastructure estimate", value: format(result.infrastructureEstimate) },
                { label: "Total monthly estimate", value: format(result.totalMonthlyEstimate), emphasis: true },
                { label: "Cost / user", value: format(result.costPerUser) },
                { label: "Cost / request", value: format(result.costPerRequest) },
              ]}
            />
            {result.warnings.map((warning) => (
              <WarningBox key={warning}>{warning}</WarningBox>
            ))}
          </>
        ) : (
          <InfoBox tone="error">Fix the errors above to see a cost estimate.</InfoBox>
        )}

        <InfoBox tone="warning">
          {PRICING_DISCLAIMER} This is an estimate based on the assumptions above, not a
          guarantee — verify infrastructure costs against your provider&apos;s actual pricing.
        </InfoBox>

        <div className="flex flex-wrap gap-3">
          <CopyButton
            getText={() => (result ? `Estimated monthly cost: ${format(result.totalMonthlyEstimate)}` : "")}
            onCopy={() => trackCopyResult("ai-project-cost-calculator")}
          />
          <ResetButton onClick={reset} />
          <LinkButton href="/planner" variant="secondary" className="ml-auto">
            Continue in AI Budget Planner →
          </LinkButton>
        </div>
      </div>
    </Card>
  );
}

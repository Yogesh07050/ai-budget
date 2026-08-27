import { calculateLlmCost } from "./llm-cost";
import { calculateEmbeddingCost } from "./embedding";
import type { ModelPricing, EmbeddingModelPricing } from "@/lib/types";

export type AppType =
  | "chatbot"
  | "rag-chatbot"
  | "document-qa"
  | "summarizer"
  | "content-generator"
  | "agent"
  | "classification"
  | "custom";

export interface RagUsageInput {
  documents: number;
  avgTokensPerDocument: number;
  chunkSize: number;
  chunkOverlap: number;
  retrievedChunksPerQuery: number;
  reindexesPerMonth: number;
}

export interface InfrastructureInput {
  vectorDbMonthlyEstimate: number;
  storageMonthlyEstimate: number;
  cachingMonthlyEstimate: number;
  hostingMonthlyEstimate: number;
  otherMonthlyEstimate: number;
}

export interface ProjectCostInput {
  appType: AppType;
  monthlyUsers: number;
  requestsPerUserPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  ragEnabled: boolean;
  rag: RagUsageInput;
  llmPricing: Pick<ModelPricing, "inputPricePerMillionTokens" | "outputPricePerMillionTokens">;
  embeddingPricing: Pick<EmbeddingModelPricing, "pricePerMillionTokens">;
  infrastructure: InfrastructureInput;
}

export interface ProjectCostResult {
  monthlyRequests: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  embeddingVolumeTokens: number;
  llmCost: number;
  embeddingCost: number;
  infrastructureBreakdown: { key: keyof InfrastructureInput; label: string; amount: number }[];
  infrastructureEstimate: number;
  totalMonthlyEstimate: number;
  costPerUser: number;
  costPerRequest: number;
  warnings: string[];
}

const INFRA_LABELS: Record<keyof InfrastructureInput, string> = {
  vectorDbMonthlyEstimate: "Vector database",
  storageMonthlyEstimate: "Storage",
  cachingMonthlyEstimate: "Caching",
  hostingMonthlyEstimate: "Hosting",
  otherMonthlyEstimate: "Other",
};

export function calculateProjectCost(input: ProjectCostInput): ProjectCostResult {
  const {
    monthlyUsers,
    requestsPerUserPerMonth,
    avgInputTokens,
    avgOutputTokens,
    ragEnabled,
    rag,
    llmPricing,
    embeddingPricing,
    infrastructure,
  } = input;

  const warnings: string[] = [];
  const monthlyRequests = Math.max(0, monthlyUsers) * Math.max(0, requestsPerUserPerMonth);

  const retrievedTokensPerRequest = ragEnabled
    ? Math.max(0, rag.retrievedChunksPerQuery) * Math.max(0, rag.chunkSize)
    : 0;

  const effectiveInputTokensPerRequest = Math.max(0, avgInputTokens) + retrievedTokensPerRequest;

  const monthlyInputTokens = monthlyRequests * effectiveInputTokensPerRequest;
  const monthlyOutputTokens = monthlyRequests * Math.max(0, avgOutputTokens);

  const llm = calculateLlmCost({
    inputTokens: effectiveInputTokensPerRequest,
    outputTokens: Math.max(0, avgOutputTokens),
    requests: monthlyRequests,
    pricing: llmPricing,
  });

  let embeddingCost = 0;
  let embeddingVolumeTokens = 0;

  if (ragEnabled) {
    const embedding = calculateEmbeddingCost({
      documents: Math.max(0, rag.documents),
      avgTokensPerDocument: Math.max(0, rag.avgTokensPerDocument),
      reindexesPerMonth: Math.max(0, rag.reindexesPerMonth),
      pricing: embeddingPricing,
    });
    embeddingCost = embedding.estimatedCost;
    embeddingVolumeTokens = embedding.totalTokens;

    if (rag.chunkOverlap >= rag.chunkSize && rag.chunkSize > 0) {
      warnings.push("RAG chunk overlap should be smaller than chunk size.");
    }
  }

  const infrastructureBreakdown = (
    Object.keys(INFRA_LABELS) as (keyof InfrastructureInput)[]
  ).map((key) => ({
    key,
    label: INFRA_LABELS[key],
    amount: Math.max(0, infrastructure[key]),
  }));

  const infrastructureEstimate = infrastructureBreakdown.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const totalMonthlyEstimate = llm.totalCost + embeddingCost + infrastructureEstimate;
  const costPerUser = monthlyUsers > 0 ? totalMonthlyEstimate / monthlyUsers : 0;
  const costPerRequest = monthlyRequests > 0 ? totalMonthlyEstimate / monthlyRequests : 0;

  return {
    monthlyRequests,
    monthlyInputTokens,
    monthlyOutputTokens,
    embeddingVolumeTokens,
    llmCost: llm.totalCost,
    embeddingCost,
    infrastructureBreakdown,
    infrastructureEstimate,
    totalMonthlyEstimate,
    costPerUser,
    costPerRequest,
    warnings,
  };
}

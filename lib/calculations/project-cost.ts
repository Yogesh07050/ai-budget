import { calculateLlmCost } from "./llm-cost";
import { calculateEmbeddingCost } from "./embedding";
import type { ModelPricing, EmbeddingModelPricing } from "@/lib/types";

export type AppType = "llm-chatbot" | "rag-chatbot" | "document-qa" | "summarization" | "custom";

export interface RagUsageInput {
  documents: number;
  avgTokensPerDocument: number;
  chunkSize: number;
  chunkOverlap: number;
  retrievedChunksPerQuery: number;
  reindexesPerMonth: number;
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
  vectorDbMonthlyEstimate: number;
  storageMonthlyEstimate: number;
}

export interface ProjectCostResult {
  monthlyRequests: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  embeddingVolumeTokens: number;
  llmCost: number;
  embeddingCost: number;
  infrastructureEstimate: number;
  totalMonthlyEstimate: number;
  costPerUser: number;
  costPerRequest: number;
  warnings: string[];
}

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
    vectorDbMonthlyEstimate,
    storageMonthlyEstimate,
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

  const infrastructureEstimate =
    Math.max(0, vectorDbMonthlyEstimate) + Math.max(0, storageMonthlyEstimate);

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
    infrastructureEstimate,
    totalMonthlyEstimate,
    costPerUser,
    costPerRequest,
    warnings,
  };
}

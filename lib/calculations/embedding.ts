import type { EmbeddingModelPricing } from "@/lib/types";

export interface EmbeddingCostInput {
  documents: number;
  avgTokensPerDocument: number;
  reindexesPerMonth: number;
  pricing: Pick<EmbeddingModelPricing, "pricePerMillionTokens">;
}

export interface EmbeddingCostResult {
  totalTokens: number;
  estimatedEmbeddings: number;
  estimatedCost: number;
  costPerDocument: number;
}

const MILLION = 1_000_000;

export function calculateEmbeddingCost(input: EmbeddingCostInput): EmbeddingCostResult {
  const { documents, avgTokensPerDocument, reindexesPerMonth, pricing } = input;

  const effectiveReindexes = Math.max(1, reindexesPerMonth);
  const estimatedEmbeddings = documents * effectiveReindexes;
  const totalTokens = documents * avgTokensPerDocument * effectiveReindexes;
  const estimatedCost = (totalTokens / MILLION) * pricing.pricePerMillionTokens;
  const costPerDocument = documents > 0 ? estimatedCost / documents : 0;

  return {
    totalTokens,
    estimatedEmbeddings,
    estimatedCost,
    costPerDocument,
  };
}

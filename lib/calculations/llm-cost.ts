import type { ModelPricing } from "@/lib/types";

export interface LlmCostInput {
  inputTokens: number;
  outputTokens: number;
  requests: number;
  pricing: Pick<ModelPricing, "inputPricePerMillionTokens" | "outputPricePerMillionTokens">;
}

export interface LlmCostResult {
  inputCost: number;
  outputCost: number;
  totalCost: number;
  costPerRequest: number;
  costPer1KRequests: number;
  costPer1MRequests: number;
}

const MILLION = 1_000_000;

export function calculateLlmCost(input: LlmCostInput): LlmCostResult {
  const { inputTokens, outputTokens, requests, pricing } = input;

  const totalInputTokens = inputTokens * requests;
  const totalOutputTokens = outputTokens * requests;

  const inputCost = (totalInputTokens / MILLION) * pricing.inputPricePerMillionTokens;
  const outputCost = (totalOutputTokens / MILLION) * pricing.outputPricePerMillionTokens;
  const totalCost = inputCost + outputCost;
  const costPerRequest = requests > 0 ? totalCost / requests : 0;

  return {
    inputCost,
    outputCost,
    totalCost,
    costPerRequest,
    costPer1KRequests: costPerRequest * 1_000,
    costPer1MRequests: costPerRequest * MILLION,
  };
}

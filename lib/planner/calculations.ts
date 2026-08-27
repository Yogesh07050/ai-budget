import { calculateProjectCost } from "@/lib/calculations/project-cost";
import { findModelPricing, findEmbeddingPricing, MODEL_PRICING, EMBEDDING_MODEL_PRICING } from "@/lib/pricing/models";
import { INFRA_LOW_MULTIPLIER, INFRA_HIGH_MULTIPLIER } from "./defaults";
import type { PlannerState, PlannerBudgetResult } from "./types";

const MILLION = 1_000_000;

export function calculatePlannerBudget(state: PlannerState): PlannerBudgetResult {
  const basePricing =
    findModelPricing(state.llmModel.provider, state.llmModel.model) ?? MODEL_PRICING[0];
  const llmPricing = {
    ...basePricing,
    inputPricePerMillionTokens:
      state.llmModel.overrideInputPrice ?? basePricing.inputPricePerMillionTokens,
    outputPricePerMillionTokens:
      state.llmModel.overrideOutputPrice ?? basePricing.outputPricePerMillionTokens,
  };
  const embeddingPricing =
    findEmbeddingPricing(state.rag.embeddingProvider, state.rag.embeddingModel) ??
    EMBEDDING_MODEL_PRICING[0];

  const project = calculateProjectCost({
    appType: state.appType,
    monthlyUsers: state.usage.monthlyUsers,
    requestsPerUserPerMonth: state.usage.requestsPerUserPerMonth,
    avgInputTokens: state.usage.avgInputTokens,
    avgOutputTokens: state.usage.avgOutputTokens,
    ragEnabled: state.ragEnabled,
    rag: state.rag,
    llmPricing,
    embeddingPricing,
    infrastructure: state.infrastructure,
  });

  const peakMultiplier = Math.max(1, state.usage.peakMultiplier || 1);
  const usageCost = project.llmCost + project.embeddingCost;

  const infrastructureBreakdown = project.infrastructureBreakdown.map((item) => ({
    key: item.key,
    label: item.label,
    amountUsd: item.amount,
  }));

  const totalLowUsd = usageCost + project.infrastructureEstimate * INFRA_LOW_MULTIPLIER;
  const totalExpectedUsd = project.totalMonthlyEstimate;
  const totalHighUsd = usageCost * peakMultiplier + project.infrastructureEstimate * INFRA_HIGH_MULTIPLIER;

  const totalTokens = project.monthlyInputTokens + project.monthlyOutputTokens;
  const costPer1MTokensUsd = totalTokens > 0 ? (usageCost / totalTokens) * MILLION : 0;

  return {
    monthlyRequests: project.monthlyRequests,
    monthlyInputTokens: project.monthlyInputTokens,
    monthlyOutputTokens: project.monthlyOutputTokens,
    embeddingVolumeTokens: project.embeddingVolumeTokens,
    llmCostUsd: project.llmCost,
    embeddingCostUsd: project.embeddingCost,
    infrastructureBreakdown,
    infrastructureCostUsd: project.infrastructureEstimate,
    totalExpectedUsd,
    totalLowUsd,
    totalHighUsd,
    costPerUserUsd: project.costPerUser,
    costPerRequestUsd: project.costPerRequest,
    costPer1KRequestsUsd: project.costPerRequest * 1_000,
    costPer1MTokensUsd,
    warnings: project.warnings,
  };
}

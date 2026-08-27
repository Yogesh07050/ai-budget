import type { AppType, RagUsageInput } from "@/lib/calculations/project-cost";

export type { AppType };

export interface PlannerUsage {
  monthlyUsers: number;
  requestsPerUserPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  peakMultiplier: number;
}

export interface PlannerModelSelection {
  provider: string;
  model: string;
  overrideInputPrice?: number;
  overrideOutputPrice?: number;
}

export interface PlannerRagState extends RagUsageInput {
  embeddingProvider: string;
  embeddingModel: string;
}

export interface PlannerInfrastructure {
  vectorDbMonthlyEstimate: number;
  storageMonthlyEstimate: number;
  cachingMonthlyEstimate: number;
  hostingMonthlyEstimate: number;
  otherMonthlyEstimate: number;
}

export interface PlannerState {
  appType: AppType;
  usage: PlannerUsage;
  llmModel: PlannerModelSelection;
  ragEnabled: boolean;
  rag: PlannerRagState;
  infrastructure: PlannerInfrastructure;
}

export interface PlannerBudgetBreakdownItem {
  key: string;
  label: string;
  amountUsd: number;
}

export interface PlannerBudgetResult {
  monthlyRequests: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  embeddingVolumeTokens: number;
  llmCostUsd: number;
  embeddingCostUsd: number;
  infrastructureBreakdown: PlannerBudgetBreakdownItem[];
  infrastructureCostUsd: number;
  totalExpectedUsd: number;
  totalLowUsd: number;
  totalHighUsd: number;
  costPerUserUsd: number;
  costPerRequestUsd: number;
  costPer1KRequestsUsd: number;
  costPer1MTokensUsd: number;
  warnings: string[];
}

export interface PlannerRecommendation {
  id: string;
  title: string;
  rationale: string;
  currentEstimateUsd: number;
  potentialSavingUsd: number;
  optimizedEstimateUsd: number;
}

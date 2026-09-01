import type { ModelPricing } from "@/lib/types";

/**
 * Agent loop cost.
 *
 * The thing that surprises teams: an agent re-sends its entire conversation
 * on every step, so input tokens grow with each turn and total cost scales
 * roughly with the SQUARE of the step count, not linearly. A 20-step agent
 * does not cost 20× a single call — it costs far more.
 *
 * This models the loop turn by turn rather than multiplying an average,
 * because the average is exactly what hides the quadratic.
 */

export interface AgentInput {
  /** System prompt + tool definitions, re-sent every single step. */
  systemPromptTokens: number;
  /** The user's initial request. */
  initialRequestTokens: number;
  /** Reasoning/response tokens the model generates per step. */
  outputTokensPerStep: number;
  /** Tokens returned by a tool call and appended to the conversation. */
  toolResultTokens: number;
  /** Tool calls the agent makes per step. */
  toolCallsPerStep: number;
  /** Steps in a typical agent run. */
  stepsPerRun: number;
  /** Runs per month. */
  runsPerMonth: number;
  pricing: ModelPricing;
  /** Fraction of input tokens served from prompt cache (0–1). */
  cacheHitRate?: number;
}

export interface AgentStepCost {
  step: number;
  inputTokens: number;
  outputTokens: number;
  cumulativeCostUsd: number;
}

export interface AgentResult {
  totalInputTokensPerRun: number;
  totalOutputTokensPerRun: number;
  costPerRunUsd: number;
  monthlyCostUsd: number;
  /** What a naive "one call × steps" estimate would have predicted. */
  naiveEstimatePerRunUsd: number;
  /** How many times more expensive the real loop is than the naive estimate. */
  quadraticMultiplier: number;
  costWithoutCachingUsd: number;
  cacheSavingUsd: number;
  steps: AgentStepCost[];
  warnings: string[];
}

export function calculateAgentCost(input: AgentInput): AgentResult {
  const warnings: string[] = [];

  const steps = Math.max(Math.floor(input.stepsPerRun), 1);
  const runs = Math.max(input.runsPerMonth, 0);
  const cacheHitRate = Math.min(Math.max(input.cacheHitRate ?? 0, 0), 1);

  const inputPrice = input.pricing.inputPricePerMillionTokens / 1_000_000;
  const outputPrice = input.pricing.outputPricePerMillionTokens / 1_000_000;
  const cachedPrice =
    (input.pricing.cachedInputPricePerMillionTokens ?? input.pricing.inputPricePerMillionTokens) /
    1_000_000;

  // The conversation starts with the system prompt and the user request, and
  // grows by the model's output plus every tool result on each step.
  let conversationTokens = input.systemPromptTokens + input.initialRequestTokens;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let costWithCache = 0;
  let costWithoutCache = 0;

  const stepDetails: AgentStepCost[] = [];

  for (let step = 1; step <= steps; step += 1) {
    // Every step re-sends the whole conversation so far.
    const stepInput = conversationTokens;
    const stepOutput = input.outputTokensPerStep;

    totalInputTokens += stepInput;
    totalOutputTokens += stepOutput;

    const cachedPortion = stepInput * cacheHitRate;
    const freshPortion = stepInput - cachedPortion;

    costWithCache += cachedPortion * cachedPrice + freshPortion * inputPrice + stepOutput * outputPrice;
    costWithoutCache += stepInput * inputPrice + stepOutput * outputPrice;

    stepDetails.push({
      step,
      inputTokens: stepInput,
      outputTokens: stepOutput,
      cumulativeCostUsd: costWithCache,
    });

    // Grow the conversation: the assistant's output plus each tool result.
    conversationTokens +=
      stepOutput + input.toolResultTokens * Math.max(input.toolCallsPerStep, 0);
  }

  // A naive estimate treats every step as one flat call at the opening size.
  const openingSize = input.systemPromptTokens + input.initialRequestTokens;
  const naiveEstimatePerRunUsd =
    steps * (openingSize * inputPrice + input.outputTokensPerStep * outputPrice);

  const quadraticMultiplier =
    naiveEstimatePerRunUsd > 0 ? costWithCache / naiveEstimatePerRunUsd : 1;

  if (steps >= 10 && quadraticMultiplier > 2) {
    warnings.push(
      `Context growth makes this run ${quadraticMultiplier.toFixed(1)}× more expensive than a flat per-step estimate. Trimming history or summarising older steps is the highest-leverage fix.`
    );
  }
  if (cacheHitRate === 0 && input.pricing.cachedInputPricePerMillionTokens) {
    warnings.push(
      "This model supports prompt caching and your system prompt is re-sent every step — the ideal cache case. Even a 70% hit rate would cut the bill substantially."
    );
  }
  if (input.toolResultTokens * input.toolCallsPerStep > input.outputTokensPerStep * 3) {
    warnings.push(
      "Tool results dominate context growth. Truncating or summarising tool output before appending it is usually the cheapest win available."
    );
  }

  return {
    totalInputTokensPerRun: totalInputTokens,
    totalOutputTokensPerRun: totalOutputTokens,
    costPerRunUsd: costWithCache,
    monthlyCostUsd: costWithCache * runs,
    naiveEstimatePerRunUsd,
    quadraticMultiplier,
    costWithoutCachingUsd: costWithoutCache,
    cacheSavingUsd: costWithoutCache - costWithCache,
    steps: stepDetails,
    warnings,
  };
}

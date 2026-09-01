import { calculateLlmCost } from "@/lib/calculations/llm-cost";
import { findModelPricing, MODEL_PRICING } from "@/lib/pricing/models";
import { calculatePlannerBudget } from "./calculations";
import type { PlannerState, PlannerBudgetResult, PlannerRecommendation } from "./types";

const MIN_SAVING_USD = 1;

/**
 * Rule-based optimization only — no LLM calls. Every "potential saving" is
 * computed by re-running the same calculation engine with one assumption
 * changed, so the numbers stay internally consistent with the budget above.
 * These are estimates of what *could* change, never a promise.
 */
export function generatePlannerRecommendations(
  state: PlannerState,
  result: PlannerBudgetResult
): PlannerRecommendation[] {
  const recommendations: PlannerRecommendation[] = [];

  // 1. Output tokens dominate the LLM bill.
  const llmPricing = findModelPricing(state.llmModel.provider, state.llmModel.model);
  if (llmPricing) {
    const currentSplit = calculateLlmCost({
      inputTokens: state.usage.avgInputTokens,
      outputTokens: state.usage.avgOutputTokens,
      requests: 1,
      pricing: llmPricing,
    });
    const outputShare = currentSplit.totalCost > 0 ? currentSplit.outputCost / currentSplit.totalCost : 0;

    if (outputShare > 0.55 && state.usage.avgOutputTokens > 50) {
      const optimizedState: PlannerState = {
        ...state,
        usage: { ...state.usage, avgOutputTokens: Math.round(state.usage.avgOutputTokens * 0.7) },
      };
      const optimized = calculatePlannerBudget(optimizedState);
      const saving = result.totalExpectedUsd - optimized.totalExpectedUsd;

      if (saving > MIN_SAVING_USD) {
        recommendations.push({
          id: "reduce-output-length",
          title: "Reduce average output length",
          rationale:
            "Output tokens make up most of your LLM cost. Shorter responses (tighter system prompt, lower max tokens) reduce cost directly.",
          currentEstimateUsd: result.totalExpectedUsd,
          potentialSavingUsd: saving,
          optimizedEstimateUsd: optimized.totalExpectedUsd,
        });
      }
    }
  }

  // 2. A cheaper model exists for this workload.
  //
  // Only source-verified rates may drive a recommendation. Suggesting someone
  // switch models on the strength of a price we haven't confirmed against the
  // provider's own page would put an unverified number behind a real decision.
  const cheapestModel = MODEL_PRICING.filter((m) => m.verified).sort(
    (a, b) =>
      a.inputPricePerMillionTokens + a.outputPricePerMillionTokens -
      (b.inputPricePerMillionTokens + b.outputPricePerMillionTokens)
  )[0];

  if (
    llmPricing &&
    cheapestModel &&
    !(cheapestModel.provider === llmPricing.provider && cheapestModel.model === llmPricing.model)
  ) {
    const currentBlended = llmPricing.inputPricePerMillionTokens + llmPricing.outputPricePerMillionTokens;
    const cheapestBlended = cheapestModel.inputPricePerMillionTokens + cheapestModel.outputPricePerMillionTokens;

    if (currentBlended > cheapestBlended * 1.2) {
      const optimizedState: PlannerState = {
        ...state,
        llmModel: { provider: cheapestModel.provider, model: cheapestModel.model },
      };
      const optimized = calculatePlannerBudget(optimizedState);
      const saving = result.totalExpectedUsd - optimized.totalExpectedUsd;

      if (saving > MIN_SAVING_USD) {
        recommendations.push({
          id: "compare-cheaper-model",
          title: "Compare lower-cost models for this workload",
          rationale: `${cheapestModel.displayName} lists a lower per-token rate than ${llmPricing.displayName}. Cheaper models aren't always a good fit — check quality on your actual prompts before switching.`,
          currentEstimateUsd: result.totalExpectedUsd,
          potentialSavingUsd: saving,
          optimizedEstimateUsd: optimized.totalExpectedUsd,
        });
      }
    }
  }

  // 3. RAG retrieves a lot of context per query.
  if (state.ragEnabled && state.rag.retrievedChunksPerQuery > 2) {
    const reducedChunks = Math.max(1, Math.round(state.rag.retrievedChunksPerQuery * 0.6));
    const optimizedState: PlannerState = {
      ...state,
      rag: { ...state.rag, retrievedChunksPerQuery: reducedChunks },
    };
    const optimized = calculatePlannerBudget(optimizedState);
    const saving = result.totalExpectedUsd - optimized.totalExpectedUsd;

    if (saving > MIN_SAVING_USD) {
      recommendations.push({
        id: "reduce-retrieved-chunks",
        title: "Retrieve fewer chunks per query",
        rationale: `Retrieving ${state.rag.retrievedChunksPerQuery} chunks per query adds their full size to every request's input tokens. Retrieving fewer (with better ranking) reduces input-token cost.`,
        currentEstimateUsd: result.totalExpectedUsd,
        potentialSavingUsd: saving,
        optimizedEstimateUsd: optimized.totalExpectedUsd,
      });
    }
  }

  // 4. Repeated context (system prompt, retrieved chunks) is a caching candidate.
  if (llmPricing && (state.ragEnabled || result.monthlyRequests > 5000)) {
    // Modeled on Anthropic's published prompt-caching rate: a cache hit costs
    // ~10% of standard input price. We assume roughly half of input tokens
    // (system prompt + retrieved context) are cacheable across requests.
    const cachedFraction = 0.5;
    const cacheHitDiscount = 0.9;
    const discountedInputPrice =
      llmPricing.inputPricePerMillionTokens * (1 - cachedFraction * cacheHitDiscount);

    const discountedPricing = { ...llmPricing, inputPricePerMillionTokens: discountedInputPrice };
    const optimizedLlm = calculateLlmCost({
      inputTokens:
        state.usage.avgInputTokens +
        (state.ragEnabled ? state.rag.retrievedChunksPerQuery * state.rag.chunkSize : 0),
      outputTokens: state.usage.avgOutputTokens,
      requests: result.monthlyRequests,
      pricing: discountedPricing,
    });

    const saving = result.llmCostUsd - optimizedLlm.totalCost;
    const optimizedTotal = result.totalExpectedUsd - saving;

    if (saving > MIN_SAVING_USD) {
      recommendations.push({
        id: "enable-prompt-caching",
        title: "Use prompt/context caching where supported",
        rationale:
          "Repeated system prompts or retrieved context can often be cached, cutting the cost of those input tokens on providers that support prompt caching (illustrative estimate: 50% of input assumed cacheable at a 90% discount).",
        currentEstimateUsd: result.totalExpectedUsd,
        potentialSavingUsd: saving,
        optimizedEstimateUsd: optimizedTotal,
      });
    }
  }

  return recommendations;
}

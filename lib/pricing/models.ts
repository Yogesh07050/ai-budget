import type { ModelPricing, EmbeddingModelPricing } from "@/lib/types";

/**
 * SINGLE SOURCE OF TRUTH for LLM and embedding pricing.
 *
 * Every number below was checked against the provider's own pricing/docs
 * page (see `source` on each entry) on the date in `lastUpdated`. Pricing
 * changes without notice — re-verify against the source before trusting
 * this for a real budget, and update the relevant entry (bumping
 * `lastUpdated`) rather than adding pricing anywhere else in the codebase.
 */
export const PRICING_DISCLAIMER =
  "Pricing was verified against each provider's official pricing page on the date shown per model, then converted to INR at an approximate market exchange rate. Provider pricing changes without notice — confirm current rates before making a purchasing decision.";

export const MODEL_PRICING: ModelPricing[] = [
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-4o",
    displayName: "GPT-4o",
    inputPricePerMillionTokens: 2.5,
    outputPricePerMillionTokens: 10,
    contextWindowTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-4o-mini",
    displayName: "GPT-4o mini",
    inputPricePerMillionTokens: 0.15,
    outputPricePerMillionTokens: 0.6,
    contextWindowTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-opus-5",
    displayName: "Claude Opus 5",
    inputPricePerMillionTokens: 5,
    outputPricePerMillionTokens: 25,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-sonnet-5",
    displayName: "Claude Sonnet 5",
    inputPricePerMillionTokens: 2,
    outputPricePerMillionTokens: 10,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    notes: "$2/$10 introductory pricing was made Anthropic's standard price for Sonnet 5.",
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-haiku-4-5",
    displayName: "Claude Haiku 4.5",
    inputPricePerMillionTokens: 1,
    outputPricePerMillionTokens: 5,
    contextWindowTokens: 200_000,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-3.1-pro",
    displayName: "Gemini 3.1 Pro",
    inputPricePerMillionTokens: 2,
    outputPricePerMillionTokens: 12,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    notes: "Rate shown is for prompts up to 200K tokens; longer prompts are billed at a higher rate.",
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-2.5-flash",
    displayName: "Gemini 2.5 Flash",
    inputPricePerMillionTokens: 0.3,
    outputPricePerMillionTokens: 2.5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
  },
];

export const EMBEDDING_MODEL_PRICING: EmbeddingModelPricing[] = [
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "text-embedding-3-small",
    displayName: "Text Embedding 3 Small",
    pricePerMillionTokens: 0.02,
    dimensions: 1536,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "text-embedding-3-large",
    displayName: "Text Embedding 3 Large",
    pricePerMillionTokens: 0.13,
    dimensions: 3072,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://developers.openai.com/api/docs/pricing",
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-embedding-001",
    displayName: "Gemini Embedding 001",
    pricePerMillionTokens: 0.15,
    dimensions: 3072,
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
  },
];

export function findModelPricing(provider: string, model: string): ModelPricing | undefined {
  return MODEL_PRICING.find((m) => m.provider === provider && m.model === model);
}

export function findEmbeddingPricing(
  provider: string,
  model: string
): EmbeddingModelPricing | undefined {
  return EMBEDDING_MODEL_PRICING.find((m) => m.provider === provider && m.model === model);
}

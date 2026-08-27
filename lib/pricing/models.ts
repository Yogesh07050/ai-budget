import type { ModelPricing, EmbeddingModelPricing, Provider } from "@/lib/types";

/**
 * IMPORTANT — READ BEFORE EDITING
 *
 * The numbers in this file are EXAMPLE / DEMO pricing, not a live feed of
 * current provider prices. LLM and embedding pricing changes frequently and
 * this app has no backend to keep it in sync automatically.
 *
 * This is the single source of truth for pricing data used across the app.
 * To update: edit the values below and bump `lastUpdated`. Do not scatter
 * pricing numbers into components — always import from here.
 */
export const PRICING_DISCLAIMER =
  "Pricing shown is example/demo data for illustration and may not reflect current provider rates. Always verify against the provider's official pricing page before making decisions.";

export const PROVIDERS: Provider[] = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google" },
];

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
    lastUpdated: "2024-06-01",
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
    lastUpdated: "2024-06-01",
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-sonnet",
    displayName: "Claude Sonnet",
    inputPricePerMillionTokens: 3,
    outputPricePerMillionTokens: 15,
    contextWindowTokens: 200_000,
    currency: "USD",
    lastUpdated: "2024-06-01",
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-haiku",
    displayName: "Claude Haiku",
    inputPricePerMillionTokens: 0.8,
    outputPricePerMillionTokens: 4,
    contextWindowTokens: 200_000,
    currency: "USD",
    lastUpdated: "2024-06-01",
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-pro",
    displayName: "Gemini Pro",
    inputPricePerMillionTokens: 1.25,
    outputPricePerMillionTokens: 5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2024-06-01",
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-flash",
    displayName: "Gemini Flash",
    inputPricePerMillionTokens: 0.075,
    outputPricePerMillionTokens: 0.3,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2024-06-01",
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
    lastUpdated: "2024-06-01",
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "text-embedding-3-large",
    displayName: "Text Embedding 3 Large",
    pricePerMillionTokens: 0.13,
    dimensions: 3072,
    currency: "USD",
    lastUpdated: "2024-06-01",
  },
  {
    provider: "google",
    providerName: "Google",
    model: "text-embedding-004",
    displayName: "Text Embedding 004",
    pricePerMillionTokens: 0.025,
    dimensions: 768,
    currency: "USD",
    lastUpdated: "2024-06-01",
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

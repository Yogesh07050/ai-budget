import type { ModelPricing, EmbeddingModelPricing } from "@/lib/types";

/**
 * SINGLE SOURCE OF TRUTH for LLM and embedding pricing.
 *
 * Two classes of entry live here, distinguished by `verified`:
 *
 *   verified: true  — the rate was read off the provider's own pricing page
 *                     (see `source`) on the date in `lastUpdated`. Safe to
 *                     quote.
 *   verified: false — from public documentation but NOT re-checked against
 *                     the provider's page. Rendered with an "unverified"
 *                     badge everywhere it appears and excluded from
 *                     `cheapestModels()` and from the planner's
 *                     switch-model recommendation, so a community-reported
 *                     number can never become a headline claim.
 *
 * Never promote an entry to `verified: true` without actually opening
 * `source` and reading the number off the page.
 *
 * Two caveats on `verified: true` entries:
 *
 *  1. `verified` attests to the *rate*. Where a context window could not be
 *     read off the same page it is marked in `notes` as a family default.
 *  2. Where a provider documents caching as a multiplier rather than a
 *     per-model rate, `cachedInputPricePerMillionTokens` is derived from that
 *     published multiplier (see CACHE_READ_MULTIPLIER). Anthropic and OpenAI
 *     publish per-model cache rates, so theirs are read directly.
 */
export const PRICING_DISCLAIMER =
  "Pricing was verified against each provider's official pricing page on the date shown per model. Provider pricing changes without notice — confirm current rates before making a purchasing decision.";

export const UNVERIFIED_DISCLAIMER =
  "This rate has not been re-checked against the provider's official pricing page. Treat it as a rough planning figure, not a quote.";

/**
 * Prompt-cache read multipliers, applied to a model's list input price when
 * the provider documents caching as a ratio rather than a per-model rate.
 * These are the published ratios, not independently derived numbers.
 */
export const CACHE_READ_MULTIPLIER: Record<string, number> = {
  openai: 0.5,
  anthropic: 0.1,
  google: 0.25,
  deepseek: 0.1,
};

/** Anthropic and OpenAI both charge a premium to *write* a cache entry. */
export const CACHE_WRITE_MULTIPLIER: Record<string, number> = {
  anthropic: 1.25,
  openai: 1,
  google: 1,
  deepseek: 1,
};

export const MODEL_PRICING: ModelPricing[] = [
  // ---------------------------------------------------------------------
  // OpenAI — read from developers.openai.com/api/docs/pricing on 2026-09-09.
  // Context windows for the 5.6/6 flagships come from the models page the
  // same day; the 4.x windows were already on file.
  // ---------------------------------------------------------------------
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-6-astra",
    displayName: "GPT-6 Astra",
    inputPricePerMillionTokens: 10,
    outputPricePerMillionTokens: 50,
    cachedInputPricePerMillionTokens: 1,
    batchDiscount: 0.5,
    contextWindowTokens: 1_050_000,
    maxOutputTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
    tier: "frontier",
    modalities: ["text", "vision"],
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-5.6-sol",
    displayName: "GPT-5.6 Sol",
    inputPricePerMillionTokens: 4,
    outputPricePerMillionTokens: 20,
    cachedInputPricePerMillionTokens: 0.4,
    batchDiscount: 0.5,
    contextWindowTokens: 1_050_000,
    maxOutputTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
    tier: "frontier",
    modalities: ["text", "vision"],
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-5.6-terra",
    displayName: "GPT-5.6 Terra",
    inputPricePerMillionTokens: 2,
    outputPricePerMillionTokens: 12,
    cachedInputPricePerMillionTokens: 0.2,
    batchDiscount: 0.5,
    contextWindowTokens: 1_050_000,
    maxOutputTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
    tier: "balanced",
    modalities: ["text", "vision"],
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-5.6-luna",
    displayName: "GPT-5.6 Luna",
    inputPricePerMillionTokens: 0.2,
    outputPricePerMillionTokens: 1.2,
    cachedInputPricePerMillionTokens: 0.02,
    batchDiscount: 0.5,
    contextWindowTokens: 1_050_000,
    maxOutputTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
    tier: "economy",
    modalities: ["text", "vision"],
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-4.1",
    displayName: "GPT-4.1",
    inputPricePerMillionTokens: 2,
    outputPricePerMillionTokens: 8,
    cachedInputPricePerMillionTokens: 0.5,
    batchDiscount: 0.5,
    contextWindowTokens: 1_047_576,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
    tier: "balanced",
    modalities: ["text", "vision"],
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-4.1-mini",
    displayName: "GPT-4.1 mini",
    inputPricePerMillionTokens: 0.4,
    outputPricePerMillionTokens: 1.6,
    cachedInputPricePerMillionTokens: 0.1,
    batchDiscount: 0.5,
    contextWindowTokens: 1_047_576,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
    tier: "economy",
    modalities: ["text", "vision"],
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-4.1-nano",
    displayName: "GPT-4.1 nano",
    inputPricePerMillionTokens: 0.1,
    outputPricePerMillionTokens: 0.4,
    cachedInputPricePerMillionTokens: 0.025,
    batchDiscount: 0.5,
    contextWindowTokens: 1_047_576,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
    tier: "economy",
    modalities: ["text", "vision"],
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-4o",
    displayName: "GPT-4o",
    inputPricePerMillionTokens: 2.5,
    outputPricePerMillionTokens: 10,
    cachedInputPricePerMillionTokens: 1.25,
    batchDiscount: 0.5,
    contextWindowTokens: 128_000,
    maxOutputTokens: 16_384,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
    tier: "balanced",
    modalities: ["text", "vision"],
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "gpt-4o-mini",
    displayName: "GPT-4o mini",
    inputPricePerMillionTokens: 0.15,
    outputPricePerMillionTokens: 0.6,
    cachedInputPricePerMillionTokens: 0.075,
    batchDiscount: 0.5,
    contextWindowTokens: 128_000,
    maxOutputTokens: 16_384,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
    tier: "economy",
    modalities: ["text", "vision"],
  },

  // ---------------------------------------------------------------------
  // Anthropic — read from platform.claude.com pricing on 2026-09-09.
  // The page states Claude 4.6 and later include the full 1M context window
  // at standard pricing; earlier models keep their documented windows.
  // ---------------------------------------------------------------------
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-fable-5-1",
    displayName: "Claude Fable 5.1",
    inputPricePerMillionTokens: 10,
    outputPricePerMillionTokens: 50,
    cachedInputPricePerMillionTokens: 0.25,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    notes:
      "Cache hits are 0.025× base input on Fable 5.1 — a quarter of the usual 0.1× — which makes caching unusually effective on this model.",
    verified: true,
    tier: "frontier",
    modalities: ["text", "vision"],
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-opus-5",
    displayName: "Claude Opus 5",
    inputPricePerMillionTokens: 5,
    outputPricePerMillionTokens: 25,
    cachedInputPricePerMillionTokens: 0.5,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    maxOutputTokens: 64_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    verified: true,
    tier: "frontier",
    modalities: ["text", "vision"],
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-opus-4-8",
    displayName: "Claude Opus 4.8",
    inputPricePerMillionTokens: 5,
    outputPricePerMillionTokens: 25,
    cachedInputPricePerMillionTokens: 0.5,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    verified: true,
    tier: "frontier",
    modalities: ["text", "vision"],
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-sonnet-5",
    displayName: "Claude Sonnet 5",
    inputPricePerMillionTokens: 2,
    outputPricePerMillionTokens: 10,
    cachedInputPricePerMillionTokens: 0.2,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    maxOutputTokens: 64_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    notes:
      "The $2/$10 launch pricing is now the standard price; a scheduled rise to $3/$15 on 2026-09-01 did not happen.",
    verified: true,
    tier: "balanced",
    modalities: ["text", "vision"],
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-sonnet-4-6",
    displayName: "Claude Sonnet 4.6",
    inputPricePerMillionTokens: 3,
    outputPricePerMillionTokens: 15,
    cachedInputPricePerMillionTokens: 0.3,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    notes:
      "Uses the previous tokenizer. Claude 4.7 and later switched to one that produces roughly 30% more tokens for the same text, so a straight per-token price comparison across that boundary understates the newer models.",
    verified: true,
    tier: "balanced",
    modalities: ["text", "vision"],
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-haiku-4-5",
    displayName: "Claude Haiku 4.5",
    inputPricePerMillionTokens: 1,
    outputPricePerMillionTokens: 5,
    cachedInputPricePerMillionTokens: 0.1,
    batchDiscount: 0.5,
    contextWindowTokens: 200_000,
    maxOutputTokens: 64_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    verified: true,
    tier: "economy",
    modalities: ["text", "vision"],
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-opus-4-1",
    displayName: "Claude Opus 4.1",
    inputPricePerMillionTokens: 15,
    outputPricePerMillionTokens: 75,
    cachedInputPricePerMillionTokens: 1.5,
    batchDiscount: 0.5,
    contextWindowTokens: 200_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    notes: "Retired on the first-party API; still available on Bedrock and Google Cloud.",
    verified: true,
    tier: "frontier",
    modalities: ["text", "vision"],
  },
  {
    provider: "anthropic",
    providerName: "Anthropic",
    model: "claude-haiku-3-5",
    displayName: "Claude Haiku 3.5",
    inputPricePerMillionTokens: 0.8,
    outputPricePerMillionTokens: 4,
    cachedInputPricePerMillionTokens: 0.08,
    batchDiscount: 0.5,
    contextWindowTokens: 200_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    notes: "Retired on the first-party API; still available on Bedrock and Google Cloud.",
    verified: true,
    tier: "economy",
    modalities: ["text", "vision"],
  },

  // ---------------------------------------------------------------------
  // Google — read from ai.google.dev/gemini-api/docs/pricing on 2026-09-09.
  // Context windows were not on that page and the models page did not list
  // them either, so the figures below are the Gemini family default and are
  // flagged as such in `notes`.
  // ---------------------------------------------------------------------
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-3.1-pro-preview",
    displayName: "Gemini 3.1 Pro",
    inputPricePerMillionTokens: 2,
    outputPricePerMillionTokens: 12,
    cachedInputPricePerMillionTokens: 0.5,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    notes:
      "Rate shown is for prompts up to 200K tokens; above that it rises to $4 input / $18 output per million.",
    verified: true,
    tier: "frontier",
    modalities: ["text", "vision", "audio"],
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-3.8-flash",
    displayName: "Gemini 3.8 Flash",
    inputPricePerMillionTokens: 0.75,
    outputPricePerMillionTokens: 3.75,
    cachedInputPricePerMillionTokens: 0.075,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    notes:
      "Promotional pricing through 2026-12-31; doubles to $1.50 input / $7.50 output on 2027-01-01. Context window is the Gemini family default and was not stated on the pricing page.",
    verified: true,
    tier: "balanced",
    modalities: ["text", "vision", "audio"],
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-3.5-flash",
    displayName: "Gemini 3.5 Flash",
    inputPricePerMillionTokens: 1.5,
    outputPricePerMillionTokens: 9,
    cachedInputPricePerMillionTokens: 0.15,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    notes: "Context window is the Gemini family default and was not stated on the pricing page.",
    verified: true,
    tier: "balanced",
    modalities: ["text", "vision", "audio"],
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-3.5-flash-lite",
    displayName: "Gemini 3.5 Flash-Lite",
    inputPricePerMillionTokens: 0.3,
    outputPricePerMillionTokens: 2.5,
    cachedInputPricePerMillionTokens: 0.03,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    notes: "Context window is the Gemini family default and was not stated on the pricing page.",
    verified: true,
    tier: "economy",
    modalities: ["text", "vision", "audio"],
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-3.1-flash-lite",
    displayName: "Gemini 3.1 Flash-Lite",
    inputPricePerMillionTokens: 0.25,
    outputPricePerMillionTokens: 1.5,
    cachedInputPricePerMillionTokens: 0.025,
    batchDiscount: 0.5,
    contextWindowTokens: 1_000_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    notes:
      "Text, image and video input; audio input is billed higher, at $0.50 per million. Context window is the Gemini family default and was not stated on the pricing page.",
    verified: true,
    tier: "economy",
    modalities: ["text", "vision", "audio"],
  },

  // ---------------------------------------------------------------------
  // Unverified — public documentation, not re-checked against the provider's
  // own page. See UNVERIFIED_DISCLAIMER.
  // ---------------------------------------------------------------------
  {
    provider: "deepseek",
    providerName: "DeepSeek",
    model: "deepseek-chat",
    displayName: "DeepSeek V3",
    inputPricePerMillionTokens: 0.27,
    outputPricePerMillionTokens: 1.1,
    cachedInputPricePerMillionTokens: 0.07,
    contextWindowTokens: 64_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://api-docs.deepseek.com/quick_start/pricing",
    notes:
      "DeepSeek's documented lineup has moved on to v4 models (deepseek-v4-flash, deepseek-v4-pro); the pricing page did not expose rates when last checked on 2026-09-09. Treat this V3 rate as historical.",
    verified: false,
    tier: "economy",
    modalities: ["text"],
    openWeights: true,
    paramsB: 671,
  },
  {
    provider: "deepseek",
    providerName: "DeepSeek",
    model: "deepseek-reasoner",
    displayName: "DeepSeek R1",
    inputPricePerMillionTokens: 0.55,
    outputPricePerMillionTokens: 2.19,
    cachedInputPricePerMillionTokens: 0.14,
    contextWindowTokens: 64_000,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://api-docs.deepseek.com/quick_start/pricing",
    notes:
      "Reasoning model — thinking tokens are billed as output. Superseded by DeepSeek's v4 lineup; treat this rate as historical.",
    verified: false,
    tier: "balanced",
    modalities: ["text"],
    openWeights: true,
    paramsB: 671,
  },
  {
    provider: "mistral",
    providerName: "Mistral",
    model: "mistral-large-latest",
    displayName: "Mistral Large 2",
    inputPricePerMillionTokens: 2,
    outputPricePerMillionTokens: 6,
    contextWindowTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://mistral.ai/products/la-plateforme#pricing",
    verified: false,
    tier: "balanced",
    modalities: ["text"],
    openWeights: true,
    paramsB: 123,
  },
  {
    provider: "mistral",
    providerName: "Mistral",
    model: "mistral-small-latest",
    displayName: "Mistral Small 3",
    inputPricePerMillionTokens: 0.2,
    outputPricePerMillionTokens: 0.6,
    contextWindowTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://mistral.ai/products/la-plateforme#pricing",
    verified: false,
    tier: "economy",
    modalities: ["text"],
    openWeights: true,
    paramsB: 24,
  },
  {
    provider: "groq",
    providerName: "Groq",
    model: "llama-3.3-70b-versatile",
    displayName: "Llama 3.3 70B (Groq)",
    inputPricePerMillionTokens: 0.59,
    outputPricePerMillionTokens: 0.79,
    contextWindowTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://groq.com/pricing",
    notes: "Groq's differentiator is throughput (hundreds of tokens/sec), not price alone.",
    verified: false,
    tier: "economy",
    modalities: ["text"],
    openWeights: true,
    paramsB: 70,
  },
  {
    provider: "groq",
    providerName: "Groq",
    model: "llama-3.1-8b-instant",
    displayName: "Llama 3.1 8B (Groq)",
    inputPricePerMillionTokens: 0.05,
    outputPricePerMillionTokens: 0.08,
    contextWindowTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://groq.com/pricing",
    verified: false,
    tier: "economy",
    modalities: ["text"],
    openWeights: true,
    paramsB: 8,
  },
  {
    provider: "together",
    providerName: "Together AI",
    model: "meta-llama-3.1-405b-instruct",
    displayName: "Llama 3.1 405B",
    inputPricePerMillionTokens: 3.5,
    outputPricePerMillionTokens: 3.5,
    contextWindowTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://www.together.ai/pricing",
    verified: false,
    tier: "frontier",
    modalities: ["text"],
    openWeights: true,
    paramsB: 405,
  },
  {
    provider: "xai",
    providerName: "xAI",
    model: "grok-4",
    displayName: "Grok 4",
    inputPricePerMillionTokens: 3,
    outputPricePerMillionTokens: 15,
    contextWindowTokens: 256_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://docs.x.ai/docs/models",
    verified: false,
    tier: "frontier",
    modalities: ["text", "vision"],
  },
  {
    provider: "cohere",
    providerName: "Cohere",
    model: "command-r-plus",
    displayName: "Command R+",
    inputPricePerMillionTokens: 2.5,
    outputPricePerMillionTokens: 10,
    contextWindowTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://cohere.com/pricing",
    verified: false,
    tier: "balanced",
    modalities: ["text"],
  },
  {
    provider: "cohere",
    providerName: "Cohere",
    model: "command-r",
    displayName: "Command R",
    inputPricePerMillionTokens: 0.15,
    outputPricePerMillionTokens: 0.6,
    contextWindowTokens: 128_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://cohere.com/pricing",
    verified: false,
    tier: "economy",
    modalities: ["text"],
  },
  {
    provider: "amazon",
    providerName: "Amazon Bedrock",
    model: "amazon-nova-pro",
    displayName: "Nova Pro",
    inputPricePerMillionTokens: 0.8,
    outputPricePerMillionTokens: 3.2,
    contextWindowTokens: 300_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://aws.amazon.com/bedrock/pricing/",
    verified: false,
    tier: "balanced",
    modalities: ["text", "vision"],
  },
  {
    provider: "amazon",
    providerName: "Amazon Bedrock",
    model: "amazon-nova-lite",
    displayName: "Nova Lite",
    inputPricePerMillionTokens: 0.06,
    outputPricePerMillionTokens: 0.24,
    contextWindowTokens: 300_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://aws.amazon.com/bedrock/pricing/",
    verified: false,
    tier: "economy",
    modalities: ["text", "vision"],
  },
  {
    provider: "alibaba",
    providerName: "Alibaba",
    model: "qwen-2.5-72b-instruct",
    displayName: "Qwen 2.5 72B",
    inputPricePerMillionTokens: 0.4,
    outputPricePerMillionTokens: 0.4,
    contextWindowTokens: 131_072,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://www.alibabacloud.com/help/en/model-studio/models",
    verified: false,
    tier: "economy",
    modalities: ["text"],
    openWeights: true,
    paramsB: 72,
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
    truncatableTo: [512, 768, 1024, 1536],
    maxInputTokens: 8191,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "text-embedding-3-large",
    displayName: "Text Embedding 3 Large",
    pricePerMillionTokens: 0.13,
    dimensions: 3072,
    truncatableTo: [256, 1024, 3072],
    maxInputTokens: 8191,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    verified: true,
  },
  {
    provider: "openai",
    providerName: "OpenAI",
    model: "text-embedding-ada-002",
    displayName: "Text Embedding Ada 002",
    pricePerMillionTokens: 0.1,
    dimensions: 1536,
    maxInputTokens: 8191,
    currency: "USD",
    lastUpdated: "2026-09-09",
    source: "https://developers.openai.com/api/docs/pricing",
    notes: "Superseded by the v3 embeddings, which are cheaper and better.",
    verified: true,
  },
  {
    provider: "google",
    providerName: "Google",
    model: "gemini-embedding-001",
    displayName: "Gemini Embedding 001",
    pricePerMillionTokens: 0.15,
    dimensions: 3072,
    truncatableTo: [768, 1536, 3072],
    currency: "USD",
    lastUpdated: "2026-08-27",
    source: "https://ai.google.dev/gemini-api/docs/pricing",
    verified: false,
    notes: "Not listed on the pricing page when last checked on 2026-09-09.",
  },
  {
    provider: "cohere",
    providerName: "Cohere",
    model: "embed-english-v3.0",
    displayName: "Cohere Embed v3 (English)",
    pricePerMillionTokens: 0.1,
    dimensions: 1024,
    maxInputTokens: 512,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://cohere.com/pricing",
    verified: false,
  },
  {
    provider: "voyage",
    providerName: "Voyage AI",
    model: "voyage-3",
    displayName: "Voyage 3",
    pricePerMillionTokens: 0.06,
    dimensions: 1024,
    maxInputTokens: 32_000,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://docs.voyageai.com/docs/pricing",
    verified: false,
  },
  {
    provider: "mistral",
    providerName: "Mistral",
    model: "mistral-embed",
    displayName: "Mistral Embed",
    pricePerMillionTokens: 0.1,
    dimensions: 1024,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://mistral.ai/products/la-plateforme#pricing",
    verified: false,
  },
  {
    provider: "selfhosted",
    providerName: "Self-hosted",
    model: "bge-base-en-v1.5",
    displayName: "BGE Base (self-hosted)",
    pricePerMillionTokens: 0,
    dimensions: 768,
    maxInputTokens: 512,
    currency: "USD",
    lastUpdated: "2026-08-31",
    source: "https://huggingface.co/BAAI/bge-base-en-v1.5",
    notes: "No API fee — you pay for the compute that runs it. Model this in the self-hosting calculator.",
    verified: false,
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

/** Stable key used in URLs, select inputs, and the model registry. */
export function modelKey(m: Pick<ModelPricing, "provider" | "model">): string {
  return `${m.provider}:${m.model}`;
}

export function findModelByKey(key: string): ModelPricing | undefined {
  return MODEL_PRICING.find((m) => modelKey(m) === key);
}

/** URL-safe slug for a model's own landing page, e.g. "openai-gpt-4o". */
export function modelSlug(m: Pick<ModelPricing, "provider" | "model">): string {
  return `${m.provider}-${m.model}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function findModelBySlug(slug: string): ModelPricing | undefined {
  return MODEL_PRICING.find((m) => modelSlug(m) === slug);
}

/**
 * Blended price for a typical request, used to rank models. Weighted 1:3
 * input:output because most workloads read far more than they write; a
 * straight average would flatter models with cheap input and costly output.
 */
export function blendedPricePerMillion(m: ModelPricing): number {
  return m.inputPricePerMillionTokens * 0.75 + m.outputPricePerMillionTokens * 0.25;
}

/** Verified models only — an unverified rate must never win a "cheapest" claim. */
export function cheapestModels(tier?: ModelPricing["tier"], limit = 5): ModelPricing[] {
  return MODEL_PRICING.filter((m) => m.verified && (!tier || m.tier === tier))
    .slice()
    .sort((a, b) => blendedPricePerMillion(a) - blendedPricePerMillion(b))
    .slice(0, limit);
}

export function modelsByProvider(): Map<string, ModelPricing[]> {
  const map = new Map<string, ModelPricing[]>();
  for (const m of MODEL_PRICING) {
    const list = map.get(m.providerName) ?? [];
    list.push(m);
    map.set(m.providerName, list);
  }
  return map;
}

export const OPEN_WEIGHTS_MODELS = MODEL_PRICING.filter((m) => m.openWeights && m.paramsB);

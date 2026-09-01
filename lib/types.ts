export interface Provider {
  id: string;
  name: string;
}

export type ModelTier = "frontier" | "balanced" | "economy";
export type Modality = "text" | "vision" | "audio";

export interface ModelPricing {
  provider: string;
  providerName: string;
  model: string;
  displayName: string;
  inputPricePerMillionTokens: number;
  outputPricePerMillionTokens: number;
  /** Price for a cache-hit input token, when the provider offers prompt caching. */
  cachedInputPricePerMillionTokens?: number;
  /** Fraction off list price for async batch APIs, e.g. 0.5 = 50% cheaper. */
  batchDiscount?: number;
  contextWindowTokens: number;
  maxOutputTokens?: number;
  currency: "USD";
  lastUpdated: string;
  source: string;
  notes?: string;
  /**
   * True only when the rate was checked against the provider's own pricing
   * page. Unverified entries render with a visible badge and are excluded
   * from "cheapest model" rankings, so a community-reported number can
   * never masquerade as a confirmed one.
   */
  verified: boolean;
  tier: ModelTier;
  modalities: Modality[];
  /** Weights are downloadable — enables self-hosting and VRAM estimates. */
  openWeights?: boolean;
  /** Parameter count in billions, for open-weights models only. */
  paramsB?: number;
}

export interface EmbeddingModelPricing {
  provider: string;
  providerName: string;
  model: string;
  displayName: string;
  pricePerMillionTokens: number;
  dimensions: number;
  /** Dimensions the model can be truncated to without retraining (Matryoshka). */
  truncatableTo?: number[];
  maxInputTokens?: number;
  currency: "USD";
  lastUpdated: string;
  source: string;
  verified: boolean;
  notes?: string;
}

export interface RerankModelPricing {
  provider: string;
  providerName: string;
  model: string;
  displayName: string;
  /** Rerank APIs bill per search, not per token. */
  pricePerThousandSearches: number;
  documentsPerSearch: number;
  currency: "USD";
  lastUpdated: string;
  source: string;
  verified: boolean;
}

export interface AudioModelPricing {
  provider: string;
  providerName: string;
  model: string;
  displayName: string;
  kind: "stt" | "tts";
  /** STT bills per minute of audio; TTS bills per million characters. */
  pricePerMinute?: number;
  pricePerMillionCharacters?: number;
  currency: "USD";
  lastUpdated: string;
  source: string;
  verified: boolean;
}

export interface ImageModelPricing {
  provider: string;
  providerName: string;
  model: string;
  displayName: string;
  pricePerImage: number;
  resolution: string;
  quality?: string;
  currency: "USD";
  lastUpdated: string;
  source: string;
  verified: boolean;
}

export interface VectorDbPricing {
  id: string;
  name: string;
  model: "managed" | "self-hosted" | "serverless";
  /** Monthly cost floor before any usage. */
  baseMonthlyCost: number;
  /** Monthly cost per million stored vectors at the reference dimension. */
  costPerMillionVectorsPerMonth: number;
  referenceDimensions: number;
  /** Cost per million read (query) operations, where billed separately. */
  costPerMillionQueries: number;
  freeTier?: string;
  notes?: string;
  source: string;
  lastUpdated: string;
  verified: boolean;
}

export interface GpuPricing {
  id: string;
  name: string;
  vramGb: number;
  /** A representative on-demand hourly rate; varies widely by cloud and region. */
  hourlyUsd: number;
  provider: string;
  source: string;
  lastUpdated: string;
  verified: boolean;
}

export interface CalculationResult<T = Record<string, number>> {
  values: T;
  warnings: string[];
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface ArticleMeta {
  slug: string;
  title: string;
  description: string;
  category: "llm" | "rag" | "ml";
}

export type ToolCategoryId = "llm" | "rag" | "ml" | "infra" | "cost";

export interface ToolMeta {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  category: ToolCategoryId;
  /** Surfaced as a "New" badge in listings and the command palette. */
  isNew?: boolean;
}

export interface ToolCategory {
  id: ToolCategoryId;
  name: string;
  description: string;
}

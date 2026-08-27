export interface Provider {
  id: string;
  name: string;
}

export interface ModelPricing {
  provider: string;
  providerName: string;
  model: string;
  displayName: string;
  inputPricePerMillionTokens: number;
  outputPricePerMillionTokens: number;
  contextWindowTokens: number;
  currency: "USD";
  lastUpdated: string;
  source: string;
  notes?: string;
}

export interface EmbeddingModelPricing {
  provider: string;
  providerName: string;
  model: string;
  displayName: string;
  pricePerMillionTokens: number;
  dimensions: number;
  currency: "USD";
  lastUpdated: string;
  source: string;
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

export interface ToolMeta {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  category: "llm" | "rag" | "ml";
}

export interface ToolCategory {
  id: "llm" | "rag" | "ml";
  name: string;
  description: string;
}

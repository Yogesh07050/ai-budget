import type { AppType, PlannerState } from "./types";
import { MODEL_PRICING, EMBEDDING_MODEL_PRICING, findModelPricing } from "@/lib/pricing/models";

export interface ApplicationTypeMeta {
  id: AppType;
  title: string;
  description: string;
  ragDefault: boolean;
  ragOptional: boolean;
}

export const APPLICATION_TYPES: ApplicationTypeMeta[] = [
  {
    id: "chatbot",
    title: "AI Chatbot",
    description: "A conversational assistant answering from the model's own knowledge.",
    ragDefault: false,
    ragOptional: true,
  },
  {
    id: "rag-chatbot",
    title: "RAG Chatbot",
    description: "A chatbot that retrieves from your own documents before answering.",
    ragDefault: true,
    ragOptional: false,
  },
  {
    id: "document-qa",
    title: "Document Q&A",
    description: "Answers questions about a specific set of uploaded documents.",
    ragDefault: true,
    ragOptional: false,
  },
  {
    id: "summarizer",
    title: "AI Summarizer",
    description: "Condenses long documents, articles, or transcripts.",
    ragDefault: false,
    ragOptional: true,
  },
  {
    id: "content-generator",
    title: "AI Content Generator",
    description: "Produces long-form written content from a short brief.",
    ragDefault: false,
    ragOptional: true,
  },
  {
    id: "agent",
    title: "AI Agent",
    description: "Plans and calls tools across multiple steps to complete a task.",
    ragDefault: false,
    ragOptional: true,
  },
  {
    id: "classification",
    title: "Classification System",
    description: "Labels or categorizes incoming text — short outputs, high volume.",
    ragDefault: false,
    ragOptional: false,
  },
  {
    id: "custom",
    title: "Custom AI Application",
    description: "Configure every assumption yourself.",
    ragDefault: false,
    ragOptional: true,
  },
];

export function getApplicationType(appType: AppType): ApplicationTypeMeta {
  return APPLICATION_TYPES.find((a) => a.id === appType) ?? APPLICATION_TYPES[0];
}

interface UsagePreset {
  monthlyUsers: number;
  requestsPerUserPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  peakMultiplier: number;
}

const USAGE_PRESETS: Record<AppType, UsagePreset> = {
  chatbot: { monthlyUsers: 1000, requestsPerUserPerMonth: 20, avgInputTokens: 300, avgOutputTokens: 300, peakMultiplier: 1.5 },
  "rag-chatbot": { monthlyUsers: 1000, requestsPerUserPerMonth: 20, avgInputTokens: 300, avgOutputTokens: 300, peakMultiplier: 1.5 },
  "document-qa": { monthlyUsers: 200, requestsPerUserPerMonth: 10, avgInputTokens: 200, avgOutputTokens: 400, peakMultiplier: 1.3 },
  summarizer: { monthlyUsers: 500, requestsPerUserPerMonth: 15, avgInputTokens: 2000, avgOutputTokens: 300, peakMultiplier: 1.2 },
  "content-generator": { monthlyUsers: 300, requestsPerUserPerMonth: 30, avgInputTokens: 200, avgOutputTokens: 800, peakMultiplier: 1.4 },
  agent: { monthlyUsers: 200, requestsPerUserPerMonth: 40, avgInputTokens: 500, avgOutputTokens: 500, peakMultiplier: 1.6 },
  classification: { monthlyUsers: 2000, requestsPerUserPerMonth: 50, avgInputTokens: 200, avgOutputTokens: 20, peakMultiplier: 1.2 },
  custom: { monthlyUsers: 1000, requestsPerUserPerMonth: 20, avgInputTokens: 300, avgOutputTokens: 300, peakMultiplier: 1.3 },
};

const RAG_PRESET = {
  documents: 5000,
  avgTokensPerDocument: 500,
  chunkSize: 500,
  chunkOverlap: 50,
  retrievedChunksPerQuery: 4,
  reindexesPerMonth: 1,
};

/** Every category is a monthly $/month figure the user supplies — deliberately no
 *  default guess for vector DB/storage/caching, since real numbers depend entirely
 *  on the vendor and configuration chosen. Hosting/other get a light starting point. */
const INFRA_DEFAULTS = {
  vectorDbMonthlyEstimate: 20,
  storageMonthlyEstimate: 5,
  cachingMonthlyEstimate: 5,
  hostingMonthlyEstimate: 25,
  otherMonthlyEstimate: 5,
};

/** Uncertainty band applied to the infrastructure portion of the budget: real infra
 *  spend commonly ranges from half your estimate to 2.5x it, depending on vendor,
 *  region, and how efficiently the deployment is configured. */
export const INFRA_LOW_MULTIPLIER = 0.5;
export const INFRA_HIGH_MULTIPLIER = 2.5;

/**
 * Named rather than indexed into MODEL_PRICING: an index quietly becomes a
 * different — and possibly far pricier — default the moment the pricing list
 * is reordered, which is exactly what happened when new flagships were added
 * at the top. A cheap, widely-understood model is the right starting point
 * for someone who hasn't chosen yet.
 *
 * Falls back to the first entry if the named model is ever retired, so the
 * planner still starts with something valid.
 */
const DEFAULT_LLM_KEY = { provider: "openai", model: "gpt-4o-mini" };

export const DEFAULT_LLM_MODEL = findModelPricing(
  DEFAULT_LLM_KEY.provider,
  DEFAULT_LLM_KEY.model
)
  ? DEFAULT_LLM_KEY
  : { provider: MODEL_PRICING[0].provider, model: MODEL_PRICING[0].model };

export const DEFAULT_EMBEDDING_MODEL = {
  provider: EMBEDDING_MODEL_PRICING[0].provider,
  model: EMBEDDING_MODEL_PRICING[0].model,
};

export function getDefaultPlannerState(appType: AppType = "rag-chatbot"): PlannerState {
  const usage = USAGE_PRESETS[appType];
  const meta = getApplicationType(appType);

  return {
    appType,
    usage: { ...usage },
    llmModel: { ...DEFAULT_LLM_MODEL },
    ragEnabled: meta.ragDefault,
    rag: { ...RAG_PRESET, embeddingProvider: DEFAULT_EMBEDDING_MODEL.provider, embeddingModel: DEFAULT_EMBEDDING_MODEL.model },
    infrastructure: { ...INFRA_DEFAULTS },
  };
}

/** Called when the user changes application type mid-flow: keeps their manual
 *  edits where possible, but re-applies the usage preset and RAG default so the
 *  new type doesn't inherit numbers that no longer make sense for it. */
export function applyApplicationTypeDefaults(appType: AppType): Pick<PlannerState, "appType" | "usage" | "ragEnabled"> {
  const meta = getApplicationType(appType);
  return {
    appType,
    usage: { ...USAGE_PRESETS[appType] },
    ragEnabled: meta.ragDefault,
  };
}

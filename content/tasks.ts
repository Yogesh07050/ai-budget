import type { ModelTier } from "@/lib/types";

/**
 * Task-shaped landing pages: "cheapest model for summarization", and so on.
 *
 * Each task carries the request shape that makes its ranking meaningful — a
 * model with cheap input and costly output wins on summarization and loses on
 * content generation, so ranking without a shape is meaningless.
 *
 * `minimumTier` encodes the honest caveat: the cheapest model overall is not
 * the right answer for a task that needs reasoning, and the page says so
 * rather than pointing everyone at the lowest number.
 */
export interface ModelTask {
  slug: string;
  name: string;
  /** Used in the H1: "Cheapest model for {headline}". */
  headline: string;
  description: string;
  inputTokens: number;
  outputTokens: number;
  requestsPerMonth: number;
  /** Tiers below this are listed but flagged as likely under-powered. */
  minimumTier: ModelTier;
  /** Task-specific guidance shown above the ranking. */
  guidance: string;
  relatedToolSlug: string;
}

export const MODEL_TASKS: ModelTask[] = [
  {
    slug: "summarization",
    name: "Summarization",
    headline: "summarization",
    description:
      "Long documents in, short summaries out. Input-heavy, so input price dominates the bill.",
    inputTokens: 12_000,
    outputTokens: 800,
    requestsPerMonth: 100_000,
    minimumTier: "economy",
    guidance:
      "Summarization sends far more tokens than it generates — often 15:1 — so a model's input price is what matters and its output price barely registers. This is also the workload where batch processing and prompt caching pay off most, since summaries rarely need to be instant.",
    relatedToolSlug: "prompt-caching-calculator",
  },
  {
    slug: "chatbots",
    name: "Chatbots",
    headline: "a chatbot",
    description:
      "Short questions, short answers, growing conversation history. Balanced input and output.",
    inputTokens: 1500,
    outputTokens: 400,
    requestsPerMonth: 500_000,
    minimumTier: "economy",
    guidance:
      "Chat costs are dominated by conversation history, which grows with every turn. Trimming or summarising older messages usually saves more than switching models. Watch cost per conversation rather than cost per message.",
    relatedToolSlug: "llm-cost-calculator",
  },
  {
    slug: "classification",
    name: "Classification",
    headline: "classification and extraction",
    description:
      "Tiny prompts at enormous volume, where fractions of a cent compound into real money.",
    inputTokens: 400,
    outputTokens: 60,
    requestsPerMonth: 5_000_000,
    minimumTier: "economy",
    guidance:
      "This is the one task where the very cheapest model is usually the right answer — classification is easy enough that an economy model matches a frontier one, and volume is high enough that the price difference is the whole story. Batch APIs apply cleanly here too.",
    relatedToolSlug: "llm-cost-calculator",
  },
  {
    slug: "coding",
    name: "Code generation",
    headline: "coding",
    description:
      "Large file context in, substantial code out. Both input and output prices matter.",
    inputTokens: 8000,
    outputTokens: 1200,
    requestsPerMonth: 200_000,
    minimumTier: "balanced",
    guidance:
      "Do not pick a coding model on price alone. A cheaper model that produces code needing a second attempt costs more than the expensive one that got it right first time, before counting the engineer's time. Treat this ranking as a budget check on a shortlist you chose on quality.",
    relatedToolSlug: "agent-cost-calculator",
  },
  {
    slug: "rag",
    name: "RAG question answering",
    headline: "RAG",
    description:
      "Retrieved chunks make every prompt large; answers stay short.",
    inputTokens: 4000,
    outputTokens: 500,
    requestsPerMonth: 300_000,
    minimumTier: "economy",
    guidance:
      "Retrieved context is the bulk of the prompt, so input price rules. Before switching models, check how many chunks you actually retrieve — dropping from eight to four often saves more than any model change, and frequently improves answer quality too.",
    relatedToolSlug: "vector-database-cost-calculator",
  },
  {
    slug: "agents",
    name: "AI agents",
    headline: "AI agents",
    description:
      "Multi-step loops that re-send their whole context every turn — the most expensive shape there is.",
    inputTokens: 25_000,
    outputTokens: 1500,
    requestsPerMonth: 50_000,
    minimumTier: "balanced",
    guidance:
      "Agent costs scale with the square of the step count, so the per-request figures below understate the real bill considerably. Prompt caching matters more here than model choice, because the system prompt and tool definitions are re-sent on every single step.",
    relatedToolSlug: "agent-cost-calculator",
  },
  {
    slug: "content-writing",
    name: "Content generation",
    headline: "writing content",
    description: "Short briefs in, long copy out. Output price dominates.",
    inputTokens: 800,
    outputTokens: 3000,
    requestsPerMonth: 50_000,
    minimumTier: "balanced",
    guidance:
      "This is the mirror image of summarization: you generate several times more than you send, so output price is what to compare. Models with cheap input and expensive output — common among frontier models — are at their worst here.",
    relatedToolSlug: "llm-cost-calculator",
  },
  {
    slug: "translation",
    name: "Translation",
    headline: "translation",
    description: "Roughly symmetrical input and output, at steady volume.",
    inputTokens: 2000,
    outputTokens: 2200,
    requestsPerMonth: 200_000,
    minimumTier: "economy",
    guidance:
      "Output is usually slightly longer than input, and since output costs several times more, the blended price sits close to the output rate. Non-English text also tokenizes far less efficiently — check real token counts in the Tokenizer Playground before trusting any estimate here.",
    relatedToolSlug: "tokenizer-playground",
  },
];

export function findTask(slug: string): ModelTask | undefined {
  return MODEL_TASKS.find((t) => t.slug === slug);
}

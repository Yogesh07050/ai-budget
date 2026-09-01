export interface GlossaryTerm {
  term: string;
  slug: string;
  definition: string;
  category: "tokens" | "cost" | "rag" | "infra" | "metrics";
  /** Internal link to the tool or guide that puts this term to work. */
  link?: { href: string; label: string };
}

/**
 * Plain-English definitions for the vocabulary an AI budget requires.
 * Each entry links onward to the tool that uses the concept, so the glossary
 * feeds the rest of the site rather than being a dead end.
 */
export const GLOSSARY: GlossaryTerm[] = [
  {
    term: "Token",
    slug: "token",
    category: "tokens",
    definition:
      "The unit models read and bill in. A token is a sub-word fragment produced by a byte-pair encoding tokenizer — roughly 4 characters of English prose, but far fewer for code, JSON, or non-Latin scripts.",
    link: { href: "/tools/tokenizer-playground", label: "Tokenizer Playground" },
  },
  {
    term: "Context window",
    slug: "context-window",
    category: "tokens",
    definition:
      "The maximum number of tokens a model can consider at once, covering the system prompt, conversation history, retrieved documents, and the response being generated. Exceed it and the request fails or older content is dropped.",
    link: { href: "/tools/context-window-calculator", label: "Context Window Calculator" },
  },
  {
    term: "Input vs output tokens",
    slug: "input-output-tokens",
    category: "cost",
    definition:
      "Providers bill separately for tokens you send (input/prompt) and tokens the model writes (output/completion). Output is typically 3–5× more expensive, because generation is sequential while reading a prompt can be parallelised.",
    link: { href: "/tools/llm-cost-calculator", label: "LLM Cost Calculator" },
  },
  {
    term: "Prompt caching",
    slug: "prompt-caching",
    category: "cost",
    definition:
      "Storing the model's internal representation of a repeated prompt prefix so it doesn't have to be recomputed. Cached input costs roughly 10% of list price on Anthropic and 50% on OpenAI — usually the single largest cost lever available.",
    link: { href: "/tools/prompt-caching-calculator", label: "Caching Calculator" },
  },
  {
    term: "Batch API",
    slug: "batch-api",
    category: "cost",
    definition:
      "An asynchronous endpoint that processes requests within a window (commonly 24 hours) at around 50% off list price. Suitable for evaluations, backfills, and scheduled jobs — not for anything a user is waiting on.",
    link: { href: "/tools/prompt-caching-calculator", label: "Batch Savings" },
  },
  {
    term: "Reasoning tokens",
    slug: "reasoning-tokens",
    category: "cost",
    definition:
      "Hidden tokens a reasoning model generates while thinking before it answers. They are billed as output tokens but never shown, so real costs run well above what the visible response suggests.",
  },
  {
    term: "Model routing",
    slug: "model-routing",
    category: "cost",
    definition:
      "Sending each request to the cheapest model capable of handling it rather than sending everything to your most capable model. A classifier or heuristic assigns requests to tiers.",
    link: { href: "/tools/model-router-calculator", label: "Model Router Calculator" },
  },
  {
    term: "Embedding",
    slug: "embedding",
    category: "rag",
    definition:
      "A numeric vector representing the meaning of a piece of text, so that semantically similar texts land close together. Retrieval works by comparing a query's embedding against stored document embeddings.",
    link: { href: "/tools/embedding-cost-calculator", label: "Embedding Cost Calculator" },
  },
  {
    term: "RAG (retrieval-augmented generation)",
    slug: "rag",
    category: "rag",
    definition:
      "Fetching relevant documents at query time and inserting them into the prompt, so the model answers from your data rather than only from what it memorised during training.",
    link: { href: "/learn/what-is-rag", label: "What Is RAG?" },
  },
  {
    term: "Chunking",
    slug: "chunking",
    category: "rag",
    definition:
      "Splitting documents into smaller passages before embedding them. Chunk size and overlap trade retrieval precision against cost — smaller chunks retrieve more precisely but multiply the number of vectors you store.",
    link: { href: "/tools/rag-chunk-calculator", label: "RAG Chunk Calculator" },
  },
  {
    term: "Vector database",
    slug: "vector-database",
    category: "rag",
    definition:
      "A store optimised for nearest-neighbour search over embeddings. Cost is driven by vector count, dimensions, and replica count rather than by query volume alone.",
    link: { href: "/tools/vector-database-cost-calculator", label: "Vector DB Calculator" },
  },
  {
    term: "Reranker",
    slug: "reranker",
    category: "rag",
    definition:
      "A second-stage model that re-scores retrieved candidates for relevance. Rerankers substantially improve retrieval quality and are billed per search rather than per token.",
  },
  {
    term: "Matryoshka embeddings",
    slug: "matryoshka-embeddings",
    category: "rag",
    definition:
      "Embeddings trained so they can be truncated to fewer dimensions without retraining and with modest recall loss — a direct way to cut vector storage costs.",
  },
  {
    term: "KV cache",
    slug: "kv-cache",
    category: "infra",
    definition:
      "The attention keys and values a model holds in GPU memory for every token currently in context. It grows linearly with context length and concurrency, and is usually what causes a model that loaded fine to run out of memory under load.",
    link: { href: "/tools/gpu-vram-calculator", label: "GPU VRAM Calculator" },
  },
  {
    term: "Quantization",
    slug: "quantization",
    category: "infra",
    definition:
      "Storing model weights at lower numeric precision — INT8 or INT4 rather than FP16 — to cut memory use. INT8 is near-lossless; INT4 halves memory again at a measurable quality cost.",
    link: { href: "/tools/gpu-vram-calculator", label: "GPU VRAM Calculator" },
  },
  {
    term: "GQA (grouped-query attention)",
    slug: "gqa",
    category: "infra",
    definition:
      "An architecture where several query heads share one key/value head, shrinking the KV cache dramatically — often to an eighth of what full multi-head attention would need.",
  },
  {
    term: "TTFT (time to first token)",
    slug: "ttft",
    category: "infra",
    definition:
      "How long before the first token of a response appears. With streaming enabled this, not total generation time, is what users perceive as speed.",
    link: { href: "/tools/rate-limit-calculator", label: "Latency Calculator" },
  },
  {
    term: "TPM / RPM",
    slug: "tpm-rpm",
    category: "infra",
    definition:
      "Tokens per minute and requests per minute — the two ceilings providers enforce simultaneously. Which one binds first depends on the shape of your requests, not their number.",
    link: { href: "/tools/rate-limit-calculator", label: "Rate Limit Calculator" },
  },
  {
    term: "Continuous batching",
    slug: "continuous-batching",
    category: "infra",
    definition:
      "An inference-server technique (vLLM, TGI) that adds and removes sequences from a running batch as they start and finish, dramatically improving GPU utilisation versus fixed batching.",
  },
  {
    term: "Precision, recall, F1",
    slug: "precision-recall-f1",
    category: "metrics",
    definition:
      "Classification metrics. Precision is how often your positive predictions are right; recall is how many actual positives you caught; F1 is their harmonic mean.",
    link: { href: "/tools/confusion-matrix-calculator", label: "Confusion Matrix Calculator" },
  },
  {
    term: "Cost per request",
    slug: "cost-per-request",
    category: "cost",
    definition:
      "Total spend divided by request count — the figure to track over time. It exposes prompt bloat that a total-spend number hides behind traffic growth.",
    link: { href: "/planner", label: "AI Budget Planner" },
  },
  {
    term: "Blended price",
    slug: "blended-price",
    category: "cost",
    definition:
      "A single price per million tokens that accounts for your actual input-to-output ratio. More useful than comparing input prices alone, since output rates are several times higher.",
    link: { href: "/pricing", label: "Pricing Database" },
  },
];

export const GLOSSARY_CATEGORIES: { id: GlossaryTerm["category"]; label: string }[] = [
  { id: "tokens", label: "Tokens & context" },
  { id: "cost", label: "Cost & pricing" },
  { id: "rag", label: "RAG & embeddings" },
  { id: "infra", label: "Infrastructure" },
  { id: "metrics", label: "Evaluation metrics" },
];

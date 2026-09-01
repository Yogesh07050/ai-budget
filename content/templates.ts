/**
 * Pre-filled cost scenarios.
 *
 * Most visitors don't know their token counts — they know what they're
 * building. Templates are the front door for those people: pick the thing
 * that looks like your project, land on a calculator already filled in, then
 * adjust.
 *
 * Each `href` encodes state the target calculator reads back through
 * `decodeShareState`, so a template is just a share link we wrote ourselves.
 */
export interface CostTemplate {
  slug: string;
  name: string;
  summary: string;
  /** Rough monthly cost at the encoded settings, for the card. */
  ballpark: string;
  href: string;
  tags: string[];
}

export const TEMPLATES: CostTemplate[] = [
  {
    slug: "support-chatbot",
    name: "Customer support chatbot",
    summary:
      "10,000 monthly users asking short questions against a small knowledge base, answered by a mid-tier model.",
    ballpark: "Tens of dollars a month",
    href: "/tools/what-can-i-build?budget=500&shape=chatbot",
    tags: ["chatbot", "support", "RAG"],
  },
  {
    slug: "rag-document-qa",
    name: "RAG document Q&A",
    summary:
      "A 50,000-document corpus, chunked and embedded, answering questions with retrieved context in every prompt.",
    ballpark: "Hundreds of dollars a month",
    href: "/tools/what-can-i-build?budget=2000&shape=rag",
    tags: ["RAG", "embeddings", "vector DB"],
  },
  {
    slug: "coding-agent",
    name: "Multi-step coding agent",
    summary:
      "A 12-step agent with tool calls, a 2,000-token system prompt, and context that grows every turn — the quadratic case.",
    ballpark: "Thousands of dollars a month",
    href: "/tools/agent-cost-calculator?steps=12&system=2000&runs=5000",
    tags: ["agent", "tools", "caching"],
  },
  {
    slug: "document-summarizer",
    name: "Document summarizer",
    summary:
      "Long documents in, short summaries out — the input-heavy shape where cheap-input models win decisively.",
    ballpark: "Low hundreds a month",
    href: "/tools/what-can-i-build?budget=1000&shape=summarizer",
    tags: ["summarization", "batch"],
  },
  {
    slug: "high-volume-classifier",
    name: "High-volume classifier",
    summary:
      "Millions of tiny classification calls a month, where a fraction of a cent per request still adds up.",
    ballpark: "Hundreds a month",
    href: "/tools/what-can-i-build?budget=1000&shape=classifier",
    tags: ["classification", "batch", "economy models"],
  },
  {
    slug: "self-hosted-llama",
    name: "Self-hosted Llama 70B",
    summary:
      "Running a 70B open-weights model on your own GPU, and the volume at which that beats paying per token.",
    ballpark: "From ~$1,400/mo for an always-on A100",
    href: "/tools/self-hosting-vs-api?tokens=500000000&gpu=a100-80",
    tags: ["self-hosting", "GPU", "open weights"],
  },
  {
    slug: "voice-assistant",
    name: "Voice assistant",
    summary:
      "Transcription, an LLM turn, and speech synthesis per conversation — three bills, not one.",
    ballpark: "Low hundreds a month",
    href: "/tools/audio-cost-calculator?minutes=20000&characters=5000000",
    tags: ["voice", "STT", "TTS"],
  },
  {
    slug: "vision-pipeline",
    name: "Document vision pipeline",
    summary:
      "Scanned pages sent to a vision model, where image tokens dwarf the text you send alongside them.",
    ballpark: "Hundreds to thousands a month",
    href: "/tools/image-token-calculator?width=1240&height=1754&imagesPerMonth=200000",
    tags: ["vision", "OCR", "documents"],
  },
];

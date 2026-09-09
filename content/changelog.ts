export interface ChangelogEntry {
  date: string;
  title: string;
  description: string;
  kind: "feature" | "pricing" | "fix";
}

/**
 * Product and pricing changelog.
 *
 * A dead-looking tool doesn't get bookmarked. This page is also where model
 * price changes are recorded — when a rate in `lib/pricing/models.ts` moves,
 * add an entry here so visitors can see the history rather than only the
 * current number.
 */
export const CHANGELOG: ChangelogEntry[] = [
  {
    date: "2026-09-09",
    kind: "feature",
    title: "RAG Cost Calculator, methodology page, and model/provider hubs",
    description:
      "New: a RAG Cost Calculator that adds up the whole bill — embedding your corpus, storing the vectors, and the LLM calls that answer each question — because the site could price each piece but never the total. A /methodology page now sets out where pricing comes from, how each formula works, and what the estimates assume. New /models and /providers index pages give those sections a home; the provider pages in particular had no inbound link anywhere on the site and were reachable only through the sitemap. Breadcrumb and Organization structured data added throughout.",
  },
  {
    date: "2026-09-09",
    kind: "feature",
    title: "New logo, and two duplicate tools folded away",
    description:
      "A new triangle mark — a cost breakdown as a pyramid, and a delta for change. The old Token Calculator has been retired: it estimated tokens at a flat 4 characters each, the very approximation the Tokenizer Playground exists to replace, and shipping both meant offering a wrong answer beside a right one. Model Comparison has been folded into /compare, which does the same job with a comparison tray, export, and a chart; /compare now shows every verified model when your tray is empty. Both old URLs redirect. The homepage lost two sections that were showing the same links twice.",
  },
  {
    date: "2026-09-09",
    kind: "pricing",
    title: "Pricing re-verified against OpenAI, Anthropic, and Google",
    description:
      "Every OpenAI, Anthropic, and Google rate has been read off the provider's own pricing page and is now marked verified. Added: GPT-6 Astra, GPT-5.6 Sol/Terra/Luna, Claude Fable 5.1, Claude Opus 4.8, Claude Sonnet 4.6, Claude Haiku 3.5, Gemini 3.8 Flash, Gemini 3.5 Flash, Gemini 3.5 Flash-Lite and Gemini 3.1 Flash-Lite. Removed models no longer listed by their provider: o3, o4-mini, Gemini 2.5 Pro, Gemini 2.5 Flash and Gemini 2.0 Flash. Confirmed Claude Sonnet 5 stays at $2/$10 — the increase to $3/$15 scheduled for 1 September did not happen. Two things worth knowing: Gemini 3.8 Flash is on promotional pricing that doubles on 1 January 2027, and Claude 4.7 and later use a tokenizer producing roughly 30% more tokens for the same text, so per-token prices are not directly comparable across that boundary. DeepSeek's lineup has moved to v4 models and its published rates were unreadable, so the V3/R1 entries are flagged historical.",
  },
  {
    date: "2026-09-09",
    kind: "feature",
    title: "Three-step planner, multi-model comparison, and mobile tables",
    description:
      "The planner now reaches a number in three steps instead of seven — model, RAG, and infrastructure moved to optional panels on the result. A comparison tray collects models from anywhere on the site and compares them all at once, rather than two at a time. Wide pricing tables become readable cards on phones. New: 'cheapest model for X' rankings for eight task types, vector database comparison pages, and working calculators embedded inside the guides.",
  },
  {
    date: "2026-09-07",
    kind: "feature",
    title: "Invoice analyzer, shareable preview cards, and embeddable widgets",
    description:
      "New: paste a provider usage export into the AI Invoice Analyzer to see spend by model, daily trend, cost per request, and quantified savings — parsed entirely in your browser. Shared calculator links now generate a preview card showing the actual number. Calculators can be embedded in your own site via /widgets, results export as Markdown or CSV, the planner shows a running total from step one, and there's now a price-change RSS feed, an llms.txt for AI assistants, provider pages, and a full-site search page.",
  },
  {
    date: "2026-09-01",
    kind: "feature",
    title: "13 new calculators, real tokenization, and multi-currency",
    description:
      "Added the Tokenizer Playground (real BPE tokenization in the browser, replacing the old characters ÷ 4 estimate), GPU VRAM, Self-Hosting vs API, Vector Database, Agent Cost, Image Token, Tool Schema, Prompt Caching & Batch, Model Router, Budget → Capability, Rate Limit & Latency, Speech/Audio, and Image Generation calculators. Every cost now displays in USD, INR, EUR, or GBP via the header switcher, and every calculator produces a shareable link.",
  },
  {
    date: "2026-09-01",
    kind: "pricing",
    title: "Pricing database expanded to 29 models",
    description:
      "Added DeepSeek, Mistral, Groq, Together, xAI, Cohere, Amazon Bedrock, and Alibaba alongside the existing OpenAI, Anthropic, and Google entries. Cached-input and batch pricing are now recorded per model. New entries are marked unverified until checked against the provider's own pricing page.",
  },
  {
    date: "2026-08-27",
    kind: "feature",
    title: "Guided budget planner and model comparison",
    description:
      "Introduced the multi-step AI Budget Planner with a low/expected/high range, transparent assumptions, and rule-based optimization suggestions, plus a side-by-side model comparison tool.",
  },
  {
    date: "2026-08-27",
    kind: "pricing",
    title: "Real, sourced provider pricing",
    description:
      "Replaced placeholder rates with pricing verified against OpenAI, Anthropic, and Google's own pricing pages, each carrying a source URL and verification date.",
  },
];

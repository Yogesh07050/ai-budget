import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { TokenizerPlayground } from "@/components/tools/calculators/TokenizerPlayground";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("tokenizer-playground")!;
const PATH = "/tools/tokenizer-playground";

const FAQS = [
  {
    question: "Is this the real tokenizer, or an estimate?",
    answer:
      "For the GPT-4o/GPT-4.1/o-series and GPT-4/GPT-3.5 families it is the real BPE tokenizer (o200k_base and cl100k_base), running in your browser — the same vocabularies tiktoken uses. Claude, Gemini, and Llama do not publish browser-usable tokenizers, so those are clearly marked as calibrated estimates.",
  },
  {
    question: "Does my text get sent anywhere?",
    answer:
      "No. The tokenizer vocabulary is downloaded to your browser and everything runs locally. Nothing you paste leaves the page.",
  },
  {
    question: "Why is the character-per-token ratio different for code?",
    answer:
      "BPE merges frequent character sequences into single tokens. English prose merges efficiently at roughly 4 characters per token; code, JSON, and non-Latin scripts merge much worse, sometimes approaching one token per character. This is exactly why a fixed characters ÷ 4 rule misleads.",
  },
  {
    question: "Why does the same text cost different amounts on different models?",
    answer:
      "Two reasons stack: models use different tokenizers, so the same string is a different number of tokens; and each model charges a different rate per million tokens.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Tokenizer Playground — Count Real LLM Tokens",
  description:
    "Count and visualise real BPE tokens for GPT-4o, GPT-4, Claude, Gemini, and Llama. Runs entirely in your browser — no upload, no signup.",
  path: PATH,
});

export default function TokenizerPlaygroundPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <TokenizerPlayground />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How tokenization works</h2>
            <p className="text-sm text-muted-foreground">
              Language models never see characters. Text is split by a byte-pair encoding (BPE)
              tokenizer into sub-word units drawn from a fixed vocabulary — around 200,000 entries
              for <code className="font-mono">o200k_base</code>, the encoding behind GPT-4o. Common
              words become one token; rare words, code symbols, and non-English characters split
              into several.
            </p>
            <p className="text-sm text-muted-foreground">
              That variability is why estimating from character count is unreliable. The
              approximation below holds for English prose and breaks down everywhere else:
            </p>
            <FormulaBlock>
{`English prose  ≈ 4.0 characters per token
Source code    ≈ 2.5–3.0 characters per token
JSON payloads  ≈ 2.0–2.5 characters per token
CJK text       ≈ 1.0–1.5 characters per token`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              Counting properly matters most where the numbers are largest: long system prompts,
              retrieved RAG context, and agent loops that re-send their history on every step.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

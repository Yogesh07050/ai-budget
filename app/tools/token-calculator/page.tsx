import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { TokenCalculator } from "@/components/tools/calculators/TokenCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { RelatedLinks } from "@/components/tools/RelatedLinks";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug, getRelatedTools } from "@/lib/tools";
import { getArticlesByCategory } from "@/content/learn";

const tool = getToolBySlug("token-calculator")!;
const PATH = "/tools/token-calculator";

const FAQS = [
  {
    question: "Is this an exact token count?",
    answer:
      "No. This tool estimates tokens using a character-based heuristic (roughly 4 characters per token for English text). Exact counts depend on the tokenizer used by the specific model you're calling.",
  },
  {
    question: "Why do different models count tokens differently?",
    answer:
      "Each model family uses its own tokenizer (a fixed vocabulary of subword pieces). The same text can split into a different number of tokens depending on which tokenizer processes it.",
  },
  {
    question: "Does my text get sent anywhere?",
    answer:
      "No. The estimate is computed entirely in your browser using JavaScript — your text is never transmitted to a server.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: tool.name,
  description: tool.description,
  path: PATH,
});

export default function TokenCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })} />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <TokenCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Tokens are the units LLMs actually process — not characters or words. Most
              tokenizers split text into subword pieces, so the token count depends on the
              tokenizer&apos;s vocabulary, not just text length. This tool uses a simple
              character-based approximation so you can get a fast estimate without loading a
              full tokenizer in the browser.
            </p>
            <FormulaBlock>{"estimated tokens ≈ ceil(characters / 4)"}</FormulaBlock>
            <p className="text-sm text-muted-foreground">
              For example, a 400-character paragraph estimates to roughly 100 tokens. Code,
              non-English text, and unusual punctuation typically tokenize less efficiently
              than plain English prose, so treat this as a ballpark figure.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <aside className="space-y-8">
          <RelatedLinks
            title="Related tools"
            links={getRelatedTools(tool.slug).map((t) => ({ href: `/tools/${t.slug}`, label: t.name }))}
          />
          <RelatedLinks
            title="Related guides"
            links={getArticlesByCategory(tool.category, undefined, 2).map((a) => ({
              href: `/learn/${a.slug}`,
              label: a.title,
            }))}
          />
        </aside>
      </div>
    </Container>
  );
}

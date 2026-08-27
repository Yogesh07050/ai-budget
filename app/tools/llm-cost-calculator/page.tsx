import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { LlmCostCalculator } from "@/components/tools/calculators/LlmCostCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("llm-cost-calculator")!;
const PATH = "/tools/llm-cost-calculator";

const FAQS = [
  {
    question: "Is the pricing on this page current?",
    answer:
      "No — it's clearly marked example/demo pricing for illustration. LLM pricing changes often; always check the provider's official pricing page before making a decision.",
  },
  {
    question: "Why are input and output tokens priced differently?",
    answer:
      "Most providers charge more for output tokens than input tokens, since generation is more computationally expensive than reading a prompt.",
  },
  {
    question: "How do I estimate tokens per request?",
    answer:
      "Use the Token Calculator to estimate tokens from example prompts and responses, then plug those numbers in here.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: tool.name,
  description: tool.description,
  path: PATH,
});

export default function LlmCostCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })} />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <LlmCostCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              LLM providers typically charge per million tokens, with separate rates for input
              (prompt) and output (completion) tokens. Total cost scales linearly with request
              volume.
            </p>
            <FormulaBlock>
{`input cost  = (input tokens × requests / 1,000,000) × input price
output cost = (output tokens × requests / 1,000,000) × output price
total cost  = input cost + output cost`}
            </FormulaBlock>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

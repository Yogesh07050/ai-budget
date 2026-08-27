import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { EmbeddingCostCalculator } from "@/components/tools/calculators/EmbeddingCostCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("embedding-cost-calculator")!;
const PATH = "/tools/embedding-cost-calculator";

const FAQS = [
  {
    question: "What counts as a re-index?",
    answer:
      "A re-index means re-embedding your full document set again — useful when content changes frequently. Set this to 0 if you only embed once.",
  },
  {
    question: "Do embedding costs scale with dimensions?",
    answer:
      "Pricing shown here is per token, not per dimension. Higher-dimension models can affect storage and query cost in your vector database, which this tool doesn't estimate.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: tool.name,
  description: tool.description,
  path: PATH,
});

export default function EmbeddingCostCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })} />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <EmbeddingCostCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Embedding cost scales with the total number of tokens you send through the
              embedding model — once per initial index, plus once per re-index if your content
              changes.
            </p>
            <FormulaBlock>
{`total tokens = documents × avg tokens/document × max(1, re-indexes)
cost         = (total tokens / 1,000,000) × price per million tokens`}
            </FormulaBlock>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

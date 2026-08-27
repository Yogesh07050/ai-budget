import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { AiProjectCostCalculator } from "@/components/tools/calculators/AiProjectCostCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("ai-project-cost-calculator")!;
const PATH = "/tools/ai-project-cost-calculator";

const FAQS = [
  {
    question: "Where do the vector database and storage numbers come from?",
    answer:
      "You provide them. Vector database and storage pricing vary enormously by provider and configuration, so rather than guess, this tool asks for your own monthly estimate and folds it into the total.",
  },
  {
    question: "Is this a guarantee of what I'll actually pay?",
    answer:
      "No. This is an estimate based on the assumptions you enter — real usage patterns, retries, caching, and provider-side discounts can all change actual cost.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: tool.name,
  description: tool.description,
  path: PATH,
});

export default function AiProjectCostCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })} />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <AiProjectCostCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              This tool combines the LLM cost, embedding cost, and your own infrastructure
              estimates into one monthly total, scaled by your expected usage.
            </p>
            <FormulaBlock>
{`monthly requests = monthly users × requests/user/month
total cost       = LLM cost + embedding cost + infrastructure estimate
cost / user      = total cost / monthly users
cost / request   = total cost / monthly requests`}
            </FormulaBlock>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { ContextWindowCalculator } from "@/components/tools/calculators/ContextWindowCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { RelatedLinks } from "@/components/tools/RelatedLinks";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug, getRelatedTools } from "@/lib/tools";
import { getArticlesByCategory } from "@/content/learn";

const tool = getToolBySlug("context-window-calculator")!;
const PATH = "/tools/context-window-calculator";

const FAQS = [
  {
    question: "Is using 80% of the context window always risky?",
    answer:
      "No — there's no universal threshold. Practical usable context depends on the model and how much room the application needs for output and subsequent turns.",
  },
  {
    question: "What happens if I go over the limit?",
    answer:
      "Behavior varies by provider, but requests that exceed the context limit are typically truncated or rejected outright. Check the specific model's documentation.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: tool.name,
  description: tool.description,
  path: PATH,
});

export default function ContextWindowCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })} />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <ContextWindowCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              A model&apos;s context window is the maximum number of tokens it can consider at once —
              covering the system prompt, user input, conversation history, retrieved context,
              and any tool/function definitions combined.
            </p>
            <FormulaBlock>
{`total = system + user + conversation + retrieved + tools
usage % = (total / context limit) × 100`}
            </FormulaBlock>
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

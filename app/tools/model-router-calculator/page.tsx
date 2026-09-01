import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { ModelRouterCalculator } from "@/components/tools/calculators/ModelRouterCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("model-router-calculator")!;
const PATH = "/tools/model-router-calculator";

const FAQS = [
  {
    question: "What is model routing?",
    answer:
      "Sending each request to the cheapest model that can handle it, rather than sending everything to your most capable one. A classifier — or often a simple heuristic — decides which tier a request belongs to.",
  },
  {
    question: "How do I decide which requests are 'easy'?",
    answer:
      "Start with heuristics before reaching for a classifier: prompt length, whether tools are needed, whether the user is on a paid tier, whether retrieval returned a confident match. Many teams get most of the saving from a handful of rules.",
  },
  {
    question: "Doesn't the classifier itself cost money?",
    answer:
      "Yes, and you should budget for it. A small model call to classify each request adds a few percent of the total. A pure heuristic costs nothing. Either way, the saving from routing usually dwarfs the classification overhead.",
  },
  {
    question: "What's the risk?",
    answer:
      "Routing a hard request to a weak model produces a bad answer, which often triggers a retry, an escalation, or a lost user — all of which cost more than the tokens you saved. Measure quality per tier, not just cost.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Model Router Cost Calculator",
  description:
    "Blend cheap and frontier models across your traffic and see the exact monthly saving versus using one model for everything.",
  path: PATH,
});

export default function ModelRouterPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <ModelRouterCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Routing is the highest-leverage cost optimization available to most teams, but the
              saving is hard to intuit because it depends on the traffic split rather than the
              price ratio. Sending 60% of traffic to a model that costs a fifth as much does not
              cut your bill by 60% — it cuts it by roughly 48%.
            </p>
            <FormulaBlock>
{`blended_cost = Σ (share_i × requests × cost_per_request_i)

cost_per_request_i = (input × input_price_i
                    + output × output_price_i) / 1,000,000

saving = baseline_cost − blended_cost`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              The blended rate shown above is the single number worth tracking: it is what your
              traffic actually costs per million tokens once routing is in place, and it is the
              figure to compare against any single model&apos;s list price.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

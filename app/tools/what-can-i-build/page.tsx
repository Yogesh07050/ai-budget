import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { WhatCanIBuild } from "@/components/tools/calculators/WhatCanIBuild";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("what-can-i-build")!;
const PATH = "/tools/what-can-i-build";

const FAQS = [
  {
    question: "Why start from a budget instead of token counts?",
    answer:
      "Because almost nobody knows their token counts before they build. Everyone knows their budget. Working backwards from money to capability is the question people actually have at the start of a project.",
  },
  {
    question: "Why is 20% held back for infrastructure?",
    answer:
      "Model calls are rarely the whole bill. A vector database, hosting, storage, and monitoring all cost money. Reserving a fifth of the budget keeps the answer honest — you can adjust the workload shape to explore different splits.",
  },
  {
    question: "Are these numbers a guarantee?",
    answer:
      "No. They assume the average request shape shown for each workload. Real traffic is spikier and long requests cost disproportionately more. Treat the figure as an order of magnitude, then refine it with the AI Budget Planner.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "What Can I Build With My AI Budget?",
  description:
    "Enter a monthly budget and see what you can actually ship — how many conversations, documents, or users each model supports for the money.",
  path: PATH,
});

export default function WhatCanIBuildPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <WhatCanIBuild />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Every other calculator on this site asks what you are sending and tells you what it
              costs. This one runs the arithmetic in the other direction: it takes the money and
              divides by the price of one request.
            </p>
            <FormulaBlock>
{`usable_budget = budget × (1 − infra_reserve)
cost_per_req  = (input_tokens × input_price
                + output_tokens × output_price) / 1,000,000
requests      = usable_budget / cost_per_req
users         = requests / requests_per_user_per_month`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              Each workload shape carries a typical request size drawn from the same presets the
              AI Budget Planner uses. Once you know roughly which model and volume fit your
              budget, the planner will give you a fuller estimate including infrastructure.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

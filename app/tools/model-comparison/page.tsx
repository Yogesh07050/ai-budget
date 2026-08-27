import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { ModelComparison } from "@/components/tools/calculators/ModelComparison";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("model-comparison")!;
const PATH = "/tools/model-comparison";

const FAQS = [
  {
    question: "How is 'estimated monthly cost' calculated?",
    answer:
      "It applies each model's own input/output pricing to the workload assumptions you enter above (monthly requests, average input tokens, average output tokens) — the same formula used across every calculator on this site.",
  },
  {
    question: "What happens when I click 'Use this model'?",
    answer:
      "It opens the AI Budget Planner with that model pre-selected, so you can build out the rest of your budget — usage, RAG, and infrastructure — without re-entering the model choice.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: tool.name,
  description: tool.description,
  path: PATH,
});

export default function ModelComparisonPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })} />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <ModelComparison />
          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

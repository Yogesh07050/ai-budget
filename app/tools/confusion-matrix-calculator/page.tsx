import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { ConfusionMatrixCalculator } from "@/components/tools/calculators/ConfusionMatrixCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("confusion-matrix-calculator")!;
const PATH = "/tools/confusion-matrix-calculator";

const FAQS = [
  {
    question: "Why is a metric shown as 'Undefined' instead of 0?",
    answer:
      "A metric is undefined when its denominator is zero — for example, precision is undefined when TP + FP = 0. Showing 0 in that case would misleadingly imply a measured value of zero rather than 'not computable'.",
  },
  {
    question: "When should I prioritize precision over recall?",
    answer:
      "It depends on the cost of false positives vs. false negatives in your application. See our precision vs. recall vs. F1 guide for a deeper explanation.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: tool.name,
  description: tool.description,
  path: PATH,
});

export default function ConfusionMatrixCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })} />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <ConfusionMatrixCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Formulas</h2>
            <FormulaBlock>
{`Accuracy    = (TP + TN) / (TP + TN + FP + FN)
Precision   = TP / (TP + FP)
Recall      = TP / (TP + FN)
F1          = 2 × Precision × Recall / (Precision + Recall)
Specificity = TN / (TN + FP)`}
            </FormulaBlock>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

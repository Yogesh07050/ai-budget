import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { RegressionMetricsCalculator } from "@/components/tools/calculators/RegressionMetricsCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("regression-metrics-calculator")!;
const PATH = "/tools/regression-metrics-calculator";

const FAQS = [
  {
    question: "Why is MAPE sometimes undefined?",
    answer:
      "MAPE divides the error by the actual value. When any actual value is zero, that division is undefined, so this tool skips MAPE rather than silently showing a misleading number.",
  },
  {
    question: "What does a negative R² mean?",
    answer:
      "R² can go negative when a model performs worse than simply predicting the mean of the actual values every time.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: tool.name,
  description: tool.description,
  path: PATH,
});

export default function RegressionMetricsCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })} />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <RegressionMetricsCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Formulas</h2>
            <FormulaBlock>
{`MAE  = mean(|actual − predicted|)
MSE  = mean((actual − predicted)²)
RMSE = sqrt(MSE)
R²   = 1 − (Σ(actual − predicted)² / Σ(actual − mean(actual))²)
MAPE = mean(|actual − predicted| / actual) × 100`}
            </FormulaBlock>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

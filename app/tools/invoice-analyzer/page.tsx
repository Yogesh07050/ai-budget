import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { InvoiceAnalyzer } from "@/components/tools/calculators/InvoiceAnalyzer";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("invoice-analyzer")!;
const PATH = "/tools/invoice-analyzer";

const FAQS = [
  {
    question: "Is my usage data uploaded anywhere?",
    answer:
      "No. The CSV is parsed entirely in your browser and never transmitted. There is no backend to send it to — the whole site is static. You can verify this by opening your network tab while you analyse a file.",
  },
  {
    question: "Where do I get a usage export?",
    answer:
      "OpenAI: Usage → Export in the platform dashboard. Anthropic: the Usage page in the Console. Google: Cloud Billing export. Any CSV with model, token counts, and optionally a date and request count will work — column names are matched loosely.",
  },
  {
    question: "Why is my total lower than my actual invoice?",
    answer:
      "Most likely some model names in your export don't match our pricing database — those rows contribute zero and are listed as unmatched. Fine-tuned model IDs and preview snapshots are the usual culprits. Batch, caching, and committed-use discounts also aren't visible in a usage export.",
  },
  {
    question: "How reliable are the savings estimates?",
    answer:
      "Each one recomputes your bill with a single assumption changed, and states that assumption — a 70% cache hit rate, 30% batchable traffic, half the top model's traffic routed down a tier. They are the right order of magnitude for prioritising work, not a promise. They also stack imperfectly, so treat the total as an upper bound.",
  },
  {
    question: "What should I look at first?",
    answer:
      "Cost per request over time. Total spend rising with traffic is normal; cost per request rising means your prompts are getting fatter, which is the failure mode that creeps up unnoticed.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "AI Invoice Analyzer — Where Your LLM Spend Goes",
  description:
    "Paste your OpenAI, Anthropic, or Google usage export and see spend by model, daily trend, cost per request, and quantified savings. Runs entirely in your browser.",
  path: PATH,
  og: {
    value: "Where did it go?",
    label: "Analyse your AI bill",
    subtitle: "Paste a usage export. Nothing is uploaded.",
    badge: "New",
  },
});

export default function InvoiceAnalyzerPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <InvoiceAnalyzer />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Every other calculator here estimates a cost that hasn&apos;t happened yet. This one
              reads what already did. It groups your usage rows by model and by day, prices each
              group against our pricing database, and then recomputes the bill with one assumption
              changed at a time to find what would actually move the number.
            </p>
            <FormulaBlock>
{`cost(row)      = (input × input_price + output × output_price) / 1,000,000
projected_month= (total_cost / days_covered) × 30
cost_per_request = total_cost / total_requests
input_output_ratio = total_input / total_output`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              The input-to-output ratio is the most diagnostic number on the page. Above roughly
              3:1, most of your bill is prompt tokens and prompt caching is the highest-leverage
              fix available. Below 1:1 you are generation-bound, and capping{" "}
              <code className="font-mono">max_tokens</code> matters more than anything you do to
              the prompt.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">The metric worth tracking</h2>
            <p className="text-sm text-muted-foreground">
              Watch <strong>cost per request</strong>, not total spend. Total spend rising
              alongside traffic is healthy growth. Cost per request rising means your prompts are
              quietly getting longer — more retrieved context, a longer system prompt, more tool
              definitions — and that compounds across every call you will ever make.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { SelfHostingCalculator } from "@/components/tools/calculators/SelfHostingCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("self-hosting-vs-api")!;
const PATH = "/tools/self-hosting-vs-api";

const FAQS = [
  {
    question: "At what volume does self-hosting start to make sense?",
    answer:
      "It depends entirely on which API model you are replacing. Against a cheap model like GPT-4o mini, an always-on A100 needs enormous volume to break even. Against a frontier model, the crossover arrives far sooner. The chart above shows your specific crossover point.",
  },
  {
    question: "Why does ops cost matter so much?",
    answer:
      "Because it is usually the largest hidden line item. Someone has to deploy the server, monitor it, handle GPU driver upgrades, manage model updates, and be on call when it falls over at 3am. Comparisons that set this to zero conclude self-hosting wins far more often than reality supports.",
  },
  {
    question: "What throughput should I expect?",
    answer:
      "A single A100 running a 7-8B model with vLLM and continuous batching typically sustains several hundred to over a thousand output tokens per second in aggregate. A 70B model on the same card is far slower. Benchmark your own model and hardware rather than trusting a headline figure.",
  },
  {
    question: "Are there reasons to self-host beyond cost?",
    answer:
      "Yes, and they are often the real ones: data residency and privacy requirements, no per-request rate limits, no vendor deprecating your model, custom fine-tunes, and predictable latency. This calculator only answers the money question.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Self-Hosting vs API Cost Calculator",
  description:
    "Find the monthly token volume where running your own GPU becomes cheaper than paying per token. Includes GPU cost, throughput capacity, and ops overhead.",
  path: PATH,
});

export default function SelfHostingPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <SelfHostingCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              An API costs nothing at idle and scales linearly with usage. A GPU costs the same
              whether it serves one request or a million, up to its capacity ceiling. Those two
              cost shapes cross at exactly one point.
            </p>
            <FormulaBlock>
{`api_cost       = (monthly_tokens / 1,000,000) × blended_price
self_host_cost = gpu_hourly × hours_per_month + ops_cost
break_even     = self_host_cost / blended_price × 1,000,000
capacity       = tokens_per_second × hours_per_month × 3600`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              Capacity is the constraint people forget. If your volume exceeds what one deployment
              can physically serve, you need more replicas — and the self-hosted line steps up
              rather than staying flat.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

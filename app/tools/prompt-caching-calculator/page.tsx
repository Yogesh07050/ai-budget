import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { PromptCachingCalculator } from "@/components/tools/calculators/PromptCachingCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("prompt-caching-calculator")!;
const PATH = "/tools/prompt-caching-calculator";

const FAQS = [
  {
    question: "How much does prompt caching actually save?",
    answer:
      "A cached input token costs about 10% of list price on Anthropic and 50% on OpenAI. If most of your prompt is a stable prefix and your hit rate is high, total bills commonly drop 50-80%. If your prompt is mostly variable, it saves very little.",
  },
  {
    question: "Can caching ever cost more than it saves?",
    answer:
      "Yes. Writing a cache entry carries a premium on some providers — 1.25× list price on Anthropic. Below the break-even hit rate shown above, you pay that premium more often than you collect the discount.",
  },
  {
    question: "What counts as a cacheable prefix?",
    answer:
      "Any leading portion of the prompt that is byte-identical across requests: system instructions, tool and function definitions, few-shot examples, and pinned reference documents. The cache matches on an exact prefix, so a single changed character at the start invalidates everything after it.",
  },
  {
    question: "Why do cache entries expire?",
    answer:
      "Providers hold entries for a short window — commonly around five minutes of inactivity, with longer options available. Low-traffic endpoints therefore see poor hit rates, because entries expire between requests.",
  },
  {
    question: "Can I combine caching with the batch API?",
    answer:
      "Yes, though not perfectly. Batch requests are processed asynchronously and may miss a warm cache. Treat the combined saving as somewhat less than the sum of the two.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Prompt Caching & Batch API Savings Calculator",
  description:
    "See exactly how much prompt caching and batch APIs cut your LLM bill, including the write premium and the break-even hit rate most guides ignore.",
  path: PATH,
});

export default function PromptCachingPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <PromptCachingCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Prompt caching stores the model&apos;s internal representation of a prompt prefix so
              it doesn&apos;t have to be recomputed. You pay a reduced rate when a request reuses
              that prefix, and on some providers a premium when you write the entry.
            </p>
            <FormulaBlock>
{`hit_cost   = prefix × cached_price + variable × price + output × out_price
miss_cost  = prefix × price × write_multiplier
             + variable × price + output × out_price

total = hits × hit_cost + misses × miss_cost

break_even_hit_rate = write_premium / (saving_per_hit + write_premium)`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              The batch API is simpler: a flat discount, typically 50%, in exchange for
              asynchronous processing with no latency guarantee. It suits evaluations, backfills,
              enrichment jobs, and scheduled digests — anything that can wait.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

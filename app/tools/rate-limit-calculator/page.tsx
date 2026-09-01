import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { RateLimitCalculator } from "@/components/tools/calculators/RateLimitCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("rate-limit-calculator")!;
const PATH = "/tools/rate-limit-calculator";

const FAQS = [
  {
    question: "What happens when I hit a rate limit?",
    answer:
      "The API returns HTTP 429 and your request fails. Well-built clients retry with exponential backoff, which turns a capacity problem into a latency problem; poorly built ones surface an error to the user.",
  },
  {
    question: "Which limit binds first, tokens or requests?",
    answer:
      "It depends on your request shape. Long prompts exhaust the tokens-per-minute budget first; high-frequency short calls exhaust requests-per-minute first. The calculator names whichever binds for your traffic.",
  },
  {
    question: "Why plan for 80% rather than 100%?",
    answer:
      "Because traffic is bursty. Average utilisation of 80% means regular minutes above 100%, and those minutes produce 429s. Headroom is not waste — it is what absorbs normal variance.",
  },
  {
    question: "Does latency matter more than throughput?",
    answer:
      "For user-facing features, usually. With streaming enabled, people judge responsiveness almost entirely by time to first token. A response that starts in 300ms and streams for eight seconds feels faster than one that waits three seconds and then arrives instantly.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "LLM Rate Limit & Latency Calculator",
  description:
    "Check whether your provider tier can serve your peak traffic, find which limit binds first, and estimate how fast responses will feel.",
  path: PATH,
});

export default function RateLimitPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <RateLimitCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Providers enforce two ceilings simultaneously: tokens per minute and requests per
              minute. You are limited by whichever you reach first, and which one that is depends
              on the shape of your requests rather than their number.
            </p>
            <FormulaBlock>
{`peak_rpm    = concurrent_users × requests_per_user_per_minute
peak_tpm    = peak_rpm × (input_tokens + output_tokens)

token_util  = peak_tpm / tpm_limit
request_util= peak_rpm / rpm_limit
max_users   = min(tpm_limit / (tokens_per_req × rpu),
                  rpm_limit / rpu)`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              For latency, only two numbers matter to a user on a streaming interface: how long
              until the first token appears, and whether generation outpaces reading. Below
              roughly seven tokens per second, streaming stops hiding the wait.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

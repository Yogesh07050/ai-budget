import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { ToolSchemaCalculator } from "@/components/tools/calculators/ToolSchemaCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("tool-schema-token-calculator")!;
const PATH = "/tools/tool-schema-token-calculator";

const FAQS = [
  {
    question: "Do tool definitions really get sent on every request?",
    answer:
      "Yes. Providers serialise your tool schemas into the prompt on every call so the model knows what it can invoke. Twelve well-documented tools can easily exceed 3,000 tokens — often more than the user's actual message.",
  },
  {
    question: "Does pretty-printing my JSON cost more?",
    answer:
      "No. Providers transmit the structure, not your file's indentation, so this calculator normalises to the compact form before counting. Descriptions and parameter names are what cost you.",
  },
  {
    question: "How do I reduce schema tokens?",
    answer:
      "Shorten descriptions to one line, drop enum values you never use, remove optional parameters nobody passes, and only send the tools relevant to the current step rather than your entire catalogue on every call.",
  },
  {
    question: "Should I cache my tool definitions?",
    answer:
      "Absolutely — they are byte-identical on every request, which makes them the single best cache prefix you have. On a model with a 90% cache discount this line item nearly disappears.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Tool Schema Token Calculator",
  description:
    "Measure the token tax your function and tool definitions add to every single API call, and what it costs per month.",
  path: PATH,
});

export default function ToolSchemaPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <ToolSchemaCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">The invisible line item</h2>
            <p className="text-sm text-muted-foreground">
              Tool schemas are the least-examined cost in an agent&apos;s bill. They never appear
              in your prompt template, they aren&apos;t in the conversation, and they don&apos;t
              show up when you print what you sent — but they are transmitted, tokenized, and
              billed on every request the agent makes.
            </p>
            <FormulaBlock>
{`per_call_tokens = tokens(JSON.stringify(tools))
monthly_tokens  = per_call_tokens × calls_per_month
monthly_cost    = monthly_tokens × input_price / 1,000,000

with caching:
monthly_cost    = monthly_tokens × cached_price / 1,000,000`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              Combine this with the Agent Cost Calculator to see the full picture: schemas are
              part of the fixed prefix that gets re-sent on every step of every loop, so their
              cost is multiplied by step count as well as request count.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

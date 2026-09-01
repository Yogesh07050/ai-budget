import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { AgentCostCalculator } from "@/components/tools/calculators/AgentCostCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("agent-cost-calculator")!;
const PATH = "/tools/agent-cost-calculator";

const FAQS = [
  {
    question: "Why is my agent so much more expensive than I estimated?",
    answer:
      "Because agents re-send their entire conversation on every step. Step 1 sends the system prompt; step 20 sends the system prompt plus 19 rounds of reasoning and tool output. Total input tokens grow with the square of the step count, so a 20-step agent costs far more than 20 single calls.",
  },
  {
    question: "What is the single most effective way to cut agent costs?",
    answer:
      "Prompt caching, because agents re-send a large stable prefix on every step — the ideal cache pattern. After that, truncating or summarising tool results before appending them, since tool output usually dominates context growth.",
  },
  {
    question: "Should I use a cheaper model for agent loops?",
    answer:
      "Often for the routine steps, yes. But a weaker model that takes more steps to reach the same answer can cost more overall, not less — and it fails more often. Model the step count honestly for each model rather than assuming it stays constant.",
  },
  {
    question: "Do reasoning models change this calculation?",
    answer:
      "Substantially. Reasoning models bill hidden thinking tokens as output, and those tokens are frequently several times the visible response. Raise the output-tokens-per-step figure well above what you see in the final answer.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "AI Agent Cost Calculator",
  description:
    "Model the real cost of multi-step AI agents. Accounts for context re-sent each turn, tool results, and prompt caching — the quadratic growth flat estimates miss.",
  path: PATH,
});

export default function AgentCostPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <AgentCostCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Why agent costs grow quadratically</h2>
            <p className="text-sm text-muted-foreground">
              A single API call is stateless: you send a prompt, you get a response. An agent loop
              is not. Each step appends the model&apos;s output and every tool result to the
              conversation, then re-sends the whole thing. The context at step <em>n</em> contains
              everything from steps 1 through <em>n−1</em>.
            </p>
            <FormulaBlock>
{`context(1) = system + request
context(n) = context(n−1) + output + (tool_results × tool_calls)

total_input = Σ context(i)  for i = 1..steps
            ≈ O(steps²)

cost = total_input × input_price + total_output × output_price`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              This calculator sums the loop step by step rather than multiplying an average,
              because the average is precisely what conceals the growth. The multiplier shown
              above compares the honest total against the naive &ldquo;steps × one call&rdquo;
              estimate most teams start from.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

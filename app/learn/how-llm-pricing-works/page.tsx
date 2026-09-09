import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { InlineCalculator } from "@/components/tools/InlineCalculator";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("how-llm-pricing-works")!;
const PATH = "/learn/how-llm-pricing-works";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        Most LLM providers price API usage per million tokens, and almost always split the rate
        into two numbers: an <strong>input</strong> (prompt) price and an <strong>output</strong>{" "}
        (completion) price. Output tokens are typically priced higher than input tokens because
        generating text is more computationally expensive than reading it.
      </p>

      <h2>The basic formula</h2>
      <FormulaBlock>
{`input cost  = (input tokens / 1,000,000) × input price per million
output cost = (output tokens / 1,000,000) × output price per million
total cost  = input cost + output cost`}
      </FormulaBlock>
      <p>
        Multiply by the number of requests you expect, and the cost scales linearly — which is
        exactly what the calculator below does, and what the{" "}
        <Link href="/tools/ai-project-cost-calculator">AI Project Cost Calculator</Link> does for
        a whole application.
      </p>

      <InlineCalculator
        slug="llm-cost-calculator"
        intro="Change the model and watch the same formula produce a very different bill."
      />

      <h2>What actually drives your bill</h2>
      <ul>
        <li>
          <strong>Prompt length</strong> — system prompts, few-shot examples, and conversation
          history all count as input tokens on every request.
        </li>
        <li>
          <strong>Retrieved context</strong> — in RAG systems, retrieved chunks are added to the
          input on every query.
        </li>
        <li>
          <strong>Output length</strong> — verbose responses cost more than concise ones, often
          at a higher per-token rate than input.
        </li>
        <li>
          <strong>Request volume</strong> — cost is linear in requests, so small per-request
          savings compound quickly at scale.
        </li>
      </ul>

      <h2>A note on accuracy</h2>
      <p>
        Provider pricing changes over time and varies by region, tier, and model version. Any
        pricing shown in a calculator on this site is clearly marked as example/demo data — always
        confirm current rates on the provider&apos;s official pricing page before making a
        purchasing decision.
      </p>
    </ArticleLayout>
  );
}

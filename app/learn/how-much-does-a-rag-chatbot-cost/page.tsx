import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("how-much-does-a-rag-chatbot-cost")!;
const PATH = "/learn/how-much-does-a-rag-chatbot-cost";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        There&apos;s no single answer — it depends on your usage, model, and document set. But
        walking through one example makes the cost drivers concrete. These are illustrative
        assumptions, not a quote; plug your own numbers into the{" "}
        <Link href="/planner">AI Budget Planner</Link> for a real estimate.
      </p>

      <h2>Example assumptions</h2>
      <ul>
        <li>5,000 monthly active users, 15 requests/user/month → 75,000 requests/month</li>
        <li>300 input tokens + 4 retrieved chunks of 500 tokens each = 2,300 effective input tokens/request</li>
        <li>300 output tokens/request</li>
        <li>A budget-tier LLM at roughly $0.15 / $0.60 per 1M input/output tokens</li>
        <li>10,000 documents, 500 tokens each, indexed once, on a $0.02/1M-token embedding model</li>
        <li>Illustrative infrastructure: $20 vector database + $5 storage + $25 hosting</li>
      </ul>

      <h2>Where the cost comes from</h2>
      <FormulaBlock>
{`LLM cost       = (2,300 × 75,000 / 1,000,000) × $0.15  +  (300 × 75,000 / 1,000,000) × $0.60
               ≈ $25.90 (input)  +  $13.50 (output)  =  ~$39.40

embedding cost = (10,000 × 500 / 1,000,000) × $0.02 ≈ $0.10 (one-time index)

infrastructure = $20 + $5 + $25 = $50`}
      </FormulaBlock>
      <p>
        Total: roughly <strong>$89/month</strong> — call it{" "}
        <strong>≈ ₹8,500/month</strong> at current conversion, or well under ₹1/user. The LLM call
        itself, not embeddings, is the dominant cost here — which is typical: retrieval usually
        costs far less than the tokens it adds to every request.
      </p>

      <h2>What moves this number the most</h2>
      <ul>
        <li>
          <strong>Retrieved chunks per query.</strong> Retrieving fewer, better-ranked chunks cuts
          input tokens directly — see{" "}
          <Link href="/learn/choosing-chunk-size-and-overlap">choosing chunk size and overlap</Link>.
        </li>
        <li>
          <strong>Model choice.</strong> A frontier model can cost 10–20x more per token than a
          budget model for the same request volume.
        </li>
        <li>
          <strong>Request volume.</strong> Cost is linear in requests — a viral spike changes the
          bill as much as any technical decision.
        </li>
      </ul>
      <p>
        Run your own numbers in the{" "}
        <Link href="/tools/ai-project-cost-calculator">AI Project Cost Calculator</Link> or the
        full <Link href="/planner">Planner</Link>, which also surfaces rule-based optimization
        ideas once you have a baseline.
      </p>
    </ArticleLayout>
  );
}

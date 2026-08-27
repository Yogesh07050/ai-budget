import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("how-to-calculate-ai-application-costs")!;
const PATH = "/learn/how-to-calculate-ai-application-costs";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        Estimating what an AI application will cost to run comes down to four questions: how many
        people will use it, how much will each interaction cost, does it need retrieval, and what
        infrastructure does it need beyond the model calls?
      </p>

      <h2>1. Start with usage, not pricing</h2>
      <p>
        Cost is driven by volume before it&apos;s driven by rate. Estimate monthly active users
        and requests per user per month first — a rough number is fine, since you can adjust it
        later.
      </p>
      <FormulaBlock>{"monthly requests = monthly users × requests / user / month"}</FormulaBlock>

      <h2>2. Estimate tokens per request</h2>
      <p>
        Input tokens include the system prompt, the user&apos;s message, conversation history,
        and any retrieved context. Output tokens are whatever the model generates. See{" "}
        <Link href="/learn/what-are-llm-tokens">what LLM tokens are</Link> if you need to estimate
        these from example text.
      </p>

      <h2>3. Apply model pricing</h2>
      <p>
        Multiply tokens by the selected model&apos;s per-million-token rate — see{" "}
        <Link href="/learn/how-llm-pricing-works">how LLM pricing works</Link>. This is usually the
        largest cost driver for high-volume applications.
      </p>

      <h2>4. Add retrieval cost, if applicable</h2>
      <p>
        If the application uses RAG, add embedding cost (a function of your document set size and
        re-indexing frequency) and the extra input tokens retrieved context adds to every request.
        See <Link href="/learn/what-is-rag">what RAG is</Link> for the full picture.
      </p>

      <h2>5. Add infrastructure</h2>
      <p>
        Vector database, storage, caching, and hosting costs vary too much by vendor to estimate
        generically — use your own quote or a representative low/expected/high range rather than
        a single guessed number.
      </p>

      <h2>Put it together</h2>
      <p>
        The <Link href="/planner">AI Budget Planner</Link> walks through exactly these steps and
        computes the total, with a cost breakdown and a low–high range rather than one number
        presented as exact. The{" "}
        <Link href="/tools/ai-project-cost-calculator">AI Project Cost Calculator</Link> runs the
        same calculation in a single form if you don&apos;t need the guided flow.
      </p>
    </ArticleLayout>
  );
}

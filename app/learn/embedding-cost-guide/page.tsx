import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("embedding-cost-guide")!;
const PATH = "/learn/embedding-cost-guide";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        An <strong>embedding</strong> is a numerical vector that represents the meaning of a
        piece of text, produced by an embedding model. Retrieval-augmented generation (RAG)
        systems embed documents once (or periodically) and embed queries at request time, then
        compare vectors to find relevant content.
      </p>

      <h2>How embedding cost scales</h2>
      <p>
        Embedding models are typically priced per million tokens, similar to LLMs, but without
        a separate output price — you pay once per token embedded.
      </p>
      <FormulaBlock>
{`total tokens = documents × avg tokens/document × max(1, re-indexes)
cost         = (total tokens / 1,000,000) × price per million tokens`}
      </FormulaBlock>

      <h2>Initial indexing vs. re-indexing</h2>
      <p>
        The first time you embed a document set, that&apos;s a one-time cost proportional to
        total document tokens. If your source documents change — new uploads, edits, deletions —
        you&apos;ll need to re-embed some or all of them periodically. Re-indexing frequency has
        a direct, linear effect on ongoing embedding cost.
      </p>

      <h2>What embedding cost doesn&apos;t include</h2>
      <p>
        Vector database storage and query costs are separate from embedding generation cost, and
        vary widely by provider and index configuration. Our{" "}
        <Link href="/tools/ai-project-cost-calculator">AI Project Cost Calculator</Link> lets you
        add your own infrastructure estimate alongside embedding and LLM costs to get a full
        picture.
      </p>
      <p>
        Try the <Link href="/tools/embedding-cost-calculator">Embedding Cost Calculator</Link> to
        estimate cost for your own document set.
      </p>
    </ArticleLayout>
  );
}

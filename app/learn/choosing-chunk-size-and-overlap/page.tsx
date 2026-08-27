import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("choosing-chunk-size-and-overlap")!;
const PATH = "/learn/choosing-chunk-size-and-overlap";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        There&apos;s no chunk size that&apos;s correct for every document set — but there are
        starting points worth testing before you tune further.
      </p>

      <h2>Start from your content, not a default</h2>
      <ul>
        <li>
          <strong>Dense technical text</strong> (docs, legal, code) often works better with
          smaller chunks (200–400 tokens) — a paragraph usually contains one complete idea.
        </li>
        <li>
          <strong>Conversational or narrative text</strong> (transcripts, support tickets) often
          needs larger chunks (500–800 tokens) to preserve enough context to be useful alone.
        </li>
        <li>
          <strong>Structured content</strong> (FAQs, tables) often chunks best along its natural
          boundaries — one FAQ entry or one table row-group per chunk — rather than a fixed
          token count.
        </li>
      </ul>

      <h2>Overlap: enough to preserve context, not so much you triple your cost</h2>
      <p>
        Overlap exists so an idea that spans a chunk boundary isn&apos;t split awkwardly in half.
        10–20% of chunk size is a common starting range. Overlap above ~30% usually adds embedding
        cost and near-duplicate chunks without much retrieval benefit.
      </p>

      <h2>How to actually tune it</h2>
      <ol>
        <li>Pick a reasonable starting point (e.g. 500-token chunks, 50-token overlap).</li>
        <li>Run your real queries against it and look at what gets retrieved.</li>
        <li>
          If answers miss context that&apos;s split across chunks, increase chunk size or overlap.
        </li>
        <li>
          If retrieved chunks contain irrelevant mixed topics, decrease chunk size.
        </li>
      </ol>
      <p>
        Use the <Link href="/tools/rag-chunk-calculator">RAG Chunk Calculator</Link> to see how a
        candidate chunk size and overlap translate into chunk count and cost before you commit to
        re-indexing a large document set.
      </p>
    </ArticleLayout>
  );
}

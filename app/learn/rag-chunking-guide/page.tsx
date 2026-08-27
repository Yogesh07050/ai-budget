import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("rag-chunking-guide")!;
const PATH = "/learn/rag-chunking-guide";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        Before a document can be embedded and retrieved, it&apos;s split into smaller pieces
        called <strong>chunks</strong>. Chunking exists because embedding models and retrieval
        systems work better over focused passages than entire documents — a whole 50-page PDF
        embedded as one vector loses most of its specific meaning.
      </p>

      <h2>Chunk size</h2>
      <p>
        Chunk size is the target length of each piece, usually measured in tokens. Smaller
        chunks retrieve more precisely but produce more chunks (and more embedding cost, plus
        more vectors to search). Larger chunks reduce chunk count but can dilute relevance by
        mixing multiple topics into one vector.
      </p>

      <h2>Chunk overlap</h2>
      <p>
        Overlap repeats a portion of the previous chunk at the start of the next one, so ideas
        that span a chunk boundary aren&apos;t split awkwardly in half. The
        &quot;effective step&quot; — how far each chunk advances past the last — is chunk size
        minus overlap:
      </p>
      <FormulaBlock>{"effective step = chunk size − overlap"}</FormulaBlock>
      <p>
        If overlap is greater than or equal to chunk size, the effective step becomes zero or
        negative and chunking can never progress through the document — that combination is
        always invalid.
      </p>

      <h2>There&apos;s no universally correct chunk size</h2>
      <p>
        The right chunk size and overlap depend on your documents (dense technical text vs.
        conversational transcripts), your embedding model, and how your retrieval step uses the
        results. Common starting points are chunk sizes in the 200–800 token range with 10–20%
        overlap, but treat that as a starting point to test, not a rule.
      </p>
      <p>
        Use the <Link href="/tools/rag-chunk-calculator">RAG Chunk Calculator</Link> to see how a
        given chunk size and overlap translate into chunk count for your document size.
      </p>
    </ArticleLayout>
  );
}

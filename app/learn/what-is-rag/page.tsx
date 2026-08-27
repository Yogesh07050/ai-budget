import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("what-is-rag")!;
const PATH = "/learn/what-is-rag";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        <strong>Retrieval-augmented generation (RAG)</strong> is a pattern where an LLM answers
        using content retrieved from your own documents, rather than relying only on what it
        learned during training. Instead of asking the model to answer from memory, you first
        search a document set for relevant passages, then include those passages in the prompt.
      </p>

      <h2>Why use RAG instead of just prompting the model</h2>
      <ul>
        <li>
          <strong>Your data isn&apos;t in the model.</strong> A model can&apos;t answer accurately
          about your internal docs, product, or recent data unless you give it that content.
        </li>
        <li>
          <strong>It reduces (but doesn&apos;t eliminate) hallucination.</strong> Grounding
          answers in retrieved text gives the model something concrete to work from.
        </li>
        <li>
          <strong>It scales past the context window.</strong> You can have a document set far
          larger than any single prompt could hold, and retrieve only the relevant slice per
          query.
        </li>
      </ul>

      <h2>The basic pipeline</h2>
      <ol>
        <li>Split documents into chunks (see <Link href="/learn/rag-chunking-guide">how RAG chunking works</Link>).</li>
        <li>Embed each chunk into a vector and store it in a vector database.</li>
        <li>At query time, embed the user&apos;s question and retrieve the most similar chunks.</li>
        <li>Send the retrieved chunks plus the question to the LLM as context.</li>
      </ol>
      <p>
        Every one of those steps has a cost: embedding generation, vector storage, and the extra
        input tokens retrieved context adds to every LLM call. Use the{" "}
        <Link href="/planner">AI Budget Planner</Link> to estimate all of them together, or see{" "}
        <Link href="/learn/how-much-does-a-rag-chatbot-cost">
          how much a RAG chatbot costs
        </Link>{" "}
        for a worked example.
      </p>
    </ArticleLayout>
  );
}

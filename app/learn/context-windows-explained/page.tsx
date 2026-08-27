import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("context-windows-explained")!;
const PATH = "/learn/context-windows-explained";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        A model&apos;s <strong>context window</strong> is the maximum number of tokens it can
        consider in a single request — combining everything you send in and everything it sends
        back. If your total exceeds that limit, the request is typically truncated or rejected.
      </p>

      <h2>What counts toward the context window</h2>
      <ul>
        <li>The system prompt (instructions, persona, constraints).</li>
        <li>The current user message.</li>
        <li>Prior conversation turns, if you&apos;re sending history.</li>
        <li>Retrieved context, in RAG applications.</li>
        <li>Tool or function definitions and their outputs.</li>
        <li>The model&apos;s own output tokens.</li>
      </ul>

      <FormulaBlock>
{`total = system + user + conversation + retrieved + tools + output
usage % = (total / context limit) × 100`}
      </FormulaBlock>

      <h2>Is high usage always a problem?</h2>
      <p>
        Not necessarily. There&apos;s no universal threshold at which usage becomes unsafe —
        it depends on the model and what your application still needs room for. A single-turn
        summarization task can comfortably run near the limit; a multi-turn chatbot needs
        headroom for the conversation to keep growing.
      </p>
      <p>
        Use the <Link href="/tools/context-window-calculator">Context Window Calculator</Link> to
        see how your specific prompt structure adds up against a given model&apos;s limit.
      </p>
    </ArticleLayout>
  );
}

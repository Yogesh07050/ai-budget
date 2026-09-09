import type { Metadata } from "next";
import Link from "next/link";
import { ArticleLayout } from "@/components/tools/ArticleLayout";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { InlineCalculator } from "@/components/tools/InlineCalculator";
import { buildMetadata } from "@/lib/seo/metadata";
import { getArticleBySlug } from "@/content/learn";

const article = getArticleBySlug("what-are-llm-tokens")!;
const PATH = "/learn/what-are-llm-tokens";

export const metadata: Metadata = buildMetadata({
  title: article.title,
  description: article.description,
  path: PATH,
});

export default function Page() {
  return (
    <ArticleLayout article={article}>
      <p>
        Large language models don&apos;t read text as characters or words — they read
        <strong> tokens</strong>: fixed pieces of a vocabulary that a tokenizer splits your text
        into before it ever reaches the model. A token might be a whole word (&quot;cat&quot;), part of
        a word (&quot;token&quot; + &quot;ization&quot;), a punctuation mark, or a single character, depending on
        what the tokenizer has seen during training.
      </p>

      <h2>Why not just count characters or words?</h2>
      <p>
        Every provider bills, and limits context, by token count — not characters or words. A
        rough rule of thumb for English prose is about 4 characters per token, or roughly 0.75
        words per token, but this varies significantly with the content:
      </p>

      <InlineCalculator
        slug="tokenizer-playground"
        intro="Paste code or non-English text below and watch the characters-per-token ratio fall apart — that divergence is the whole reason estimates go wrong."
      />
      <ul>
        <li>Common English words often tokenize as a single token.</li>
        <li>Rare words, names, and non-English text often split into multiple tokens.</li>
        <li>Code, symbols, and unusual formatting can tokenize less efficiently.</li>
      </ul>

      <h2>A simple approximation</h2>
      <p>
        Our <Link href="/tools/token-calculator">Token Calculator</Link> uses this
        character-based heuristic to give you an instant, client-side estimate:
      </p>
      <FormulaBlock>{"estimated tokens ≈ ceil(characters / 4)"}</FormulaBlock>
      <p>
        This is deliberately labeled as an <strong>estimate</strong>. If you need an exact count
        for a specific model, use that model&apos;s official tokenizer — the vocabulary and
        splitting rules differ between model families.
      </p>

      <h2>Why this matters</h2>
      <p>
        Token counts drive three things directly: how much a request costs (see{" "}
        <Link href="/learn/how-llm-pricing-works">how LLM pricing works</Link>), how much of the
        model&apos;s context window a prompt consumes, and whether a request fits inside that
        window at all.
      </p>
    </ArticleLayout>
  );
}

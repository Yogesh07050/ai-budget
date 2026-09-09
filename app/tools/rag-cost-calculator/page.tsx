import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { RagCostCalculator } from "@/components/tools/calculators/RagCostCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("rag-cost-calculator")!;
const PATH = "/tools/rag-cost-calculator";

const FAQS = [
  {
    question: "How much does a RAG application cost to run?",
    answer:
      "It depends almost entirely on query volume, not corpus size. Embedding a 10,000-document corpus is typically a few dollars, one off. Answering 100,000 questions a month against it — each carrying several retrieved chunks in the prompt — is usually hundreds. Past a modest traffic level, the LLM calls are 80-90% of the bill.",
  },
  {
    question: "What actually drives RAG costs?",
    answer:
      "Three things, in descending order: how many chunks you retrieve per query (they land in every prompt), how many queries you serve, and which model answers. Corpus size only affects the one-off embedding cost and the vector database line, both of which are small by comparison.",
  },
  {
    question: "Is a bigger corpus more expensive?",
    answer:
      "Much less than people expect. Doubling your documents doubles the embedding and storage cost, but those are the two smallest lines. It does not change the per-query cost at all, because you still retrieve the same handful of chunks.",
  },
  {
    question: "How do I make RAG cheaper?",
    answer:
      "Retrieve fewer chunks — going from 8 to 4 halves the retrieved tokens in every prompt and often improves answer quality by reducing noise. Then consider a cheaper answering model, and cache the fixed part of your prompt. Shrinking the corpus is almost never the answer.",
  },
  {
    question: "Does chunk overlap cost extra?",
    answer:
      "Yes, at index time. Overlap means the same text is embedded more than once, so a 512-token chunk with 64 tokens of overlap embeds roughly 14% more tokens than the raw corpus. It does not affect per-query cost.",
  },
  {
    question: "Should I include the vector database in my estimate?",
    answer:
      "Yes, but expect it to be small. Below a few million vectors, pgvector on a Postgres instance you already run costs very little, and even managed services are usually a minor line next to the LLM calls.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "RAG Cost Calculator — Embedding, Storage & Queries",
  description:
    "Calculate the full monthly cost of a RAG application: embedding your documents, storing vectors, and the LLM calls that answer each question. Free, no signup.",
  path: PATH,
  og: {
    value: "RAG cost",
    label: "Embedding + storage + queries",
    subtitle: "The whole bill, not just the embeddings",
    badge: "Calculator",
  },
});

export default function RagCostCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <RagCostCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How RAG costs break down</h2>
            <p className="text-sm text-muted-foreground">
              A retrieval-augmented application bills in three places, and they behave so
              differently that averaging them hides the real story.
            </p>
            <ul className="ml-5 list-disc space-y-2 text-sm text-muted-foreground">
              <li>
                <strong className="text-foreground">Indexing</strong> — embedding every chunk of
                your corpus. A one-off charge, repeated whenever you re-index.
              </li>
              <li>
                <strong className="text-foreground">Storage</strong> — the vector database. A
                fixed monthly cost that scales with how many vectors you hold.
              </li>
              <li>
                <strong className="text-foreground">Querying</strong> — one LLM call per question,
                whose prompt carries the retrieved chunks. Scales with traffic, and dominates
                everything else at any real volume.
              </li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">The RAG cost formula</h2>
            <FormulaBlock>
{`chunks          = corpus_tokens / (chunk_size − overlap)

indexing_cost   = chunks × chunk_size × embedding_price / 1,000,000
                  × (1 + reindexes_per_month)

storage_cost    = vector_db_base
                  + (chunks / 1,000,000) × rate × (dimensions / reference_dims)

prompt_tokens   = retrieved_chunks × chunk_size + instruction_tokens

query_cost      = queries × (prompt_tokens × input_price
                             + answer_tokens × output_price) / 1,000,000

total           = indexing_cost + storage_cost + query_cost`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              Note where <code className="font-mono">retrieved_chunks</code> sits: inside the
              per-query term, multiplied by every question you ever answer. That is why it is the
              highest-leverage number on this page, and why retrieving eight chunks instead of
              four is a decision worth making deliberately.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">A worked example</h2>
            <p className="text-sm text-muted-foreground">
              Take a support knowledge base: 10,000 documents averaging 1,200 tokens, chunked at
              512 tokens with 64 of overlap, embedded with a small embedding model, answering
              100,000 questions a month with four retrieved chunks and a mid-tier model.
            </p>
            <FormulaBlock>
{`chunks        = 12,000,000 / (512 − 64)      ≈ 26,800 chunks
indexing      = 26,800 × 512 × $0.02 / 1M     ≈ $0.27  per index pass
storage       ≈ a few dollars a month at this vector count
prompt tokens = 4 × 512 + 400                 = 2,448 per query
query cost    = 100,000 × (2,448 in + 400 out) → the dominant line`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              Embedding the entire corpus costs less than a cup of coffee. Answering the questions
              costs orders of magnitude more. Teams that budget only for embeddings — a common
              mistake, because embedding is the part that feels like &ldquo;the RAG bit&rdquo; —
              are surprised by their first invoice.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">
              Factors that affect RAG costs
            </h2>
            <ul className="ml-5 list-disc space-y-2 text-sm text-muted-foreground">
              <li>
                <strong className="text-foreground">Chunks retrieved per query</strong> — the
                single biggest lever. Every chunk is added to every prompt.
              </li>
              <li>
                <strong className="text-foreground">Chunk size</strong> — larger chunks mean fewer
                vectors but more tokens per retrieval. See the{" "}
                <Link href="/tools/rag-chunk-calculator" className="underline underline-offset-2">
                  RAG Chunk Calculator
                </Link>
                .
              </li>
              <li>
                <strong className="text-foreground">Chunk overlap</strong> — raises indexing cost
                only; per-query cost is unaffected.
              </li>
              <li>
                <strong className="text-foreground">Answering model</strong> — the same retrieval
                pipeline can cost 10× more depending on which model writes the answer.
              </li>
              <li>
                <strong className="text-foreground">Prompt caching</strong> — your fixed
                instructions can be cached; retrieved chunks change per query and cannot.
              </li>
              <li>
                <strong className="text-foreground">Re-indexing frequency</strong> — matters only
                if your documents change often.
              </li>
              <li>
                <strong className="text-foreground">Embedding dimensions</strong> — drives vector
                storage size, and many models can be truncated with little recall loss.
              </li>
            </ul>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">Assumptions</h2>
            <p className="text-sm text-muted-foreground">
              This estimate assumes every query retrieves the same number of chunks, that chunks
              are close to the configured size, and that one LLM call answers each question.
              Re-ranking, query rewriting, multi-hop retrieval, and agent loops all add calls that
              are not modelled here. Vector database figures are planning estimates, since those
              vendors price on tiers and commitments a single number cannot capture.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

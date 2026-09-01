import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { VectorDbCalculator } from "@/components/tools/calculators/VectorDbCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("vector-database-cost-calculator")!;
const PATH = "/tools/vector-database-cost-calculator";

const FAQS = [
  {
    question: "Which vector database is cheapest?",
    answer:
      "Below a few million vectors, pgvector on a Postgres instance you already run is almost always the cheapest option and the least new operational surface. Managed services earn their price at larger scale, with high query volumes, or when you don't want to own the index.",
  },
  {
    question: "How many vectors will my documents produce?",
    answer:
      "One per chunk. A 10,000-document corpus chunked at 512 tokens with 50 tokens of overlap typically yields hundreds of thousands of chunks — use the RAG Chunk Calculator to get the exact figure, then bring it here.",
  },
  {
    question: "Does dimension count really matter?",
    answer:
      "A great deal — storage scales linearly with it. Moving from 3072 to 1536 dimensions halves your index. Many modern embedding models support Matryoshka truncation, letting you shorten vectors with modest recall loss and no retraining.",
  },
  {
    question: "Why is the index bigger than the raw vectors?",
    answer:
      "HNSW, the most common index type, stores a navigable graph of links between vectors alongside the vectors themselves. That graph roughly doubles the footprint, which is why a naive count × dimensions × 4 bytes estimate comes out about half the real size.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Vector Database Cost Calculator",
  description:
    "Compare Pinecone, Qdrant, Weaviate, pgvector, Chroma, and Zilliz for your vector count and dimensions. Includes index size and storage estimates.",
  path: PATH,
});

export default function VectorDbPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <VectorDbCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Vector storage is one of the few genuinely predictable costs in an AI application:
              it follows directly from how many vectors you store and how wide each one is.
            </p>
            <FormulaBlock>
{`raw_bytes   = vectors × dimensions × bytes_per_dimension
index_bytes = raw_bytes × 1.0        (HNSW graph overhead)
total       = (raw + index + metadata) × replicas

monthly_cost = base_fee
             + (vectors / 1M) × rate × (dims / reference_dims)
             + (queries / 1M) × query_rate`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              Vendors price on different axes — some per pod, some per GB, some per read unit —
              so every figure here is normalised to one comparable monthly number. Use it to
              shortlist, then confirm against the vendor&apos;s own calculator before committing.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

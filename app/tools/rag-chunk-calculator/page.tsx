import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { RagChunkCalculator } from "@/components/tools/calculators/RagChunkCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { RelatedLinks } from "@/components/tools/RelatedLinks";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug, getRelatedTools } from "@/lib/tools";
import { getArticlesByCategory } from "@/content/learn";

const tool = getToolBySlug("rag-chunk-calculator")!;
const PATH = "/tools/rag-chunk-calculator";

const FAQS = [
  {
    question: "What is the 'right' chunk size?",
    answer:
      "There isn't one universally correct chunk size — it depends on your documents, embedding model, and retrieval strategy. Smaller chunks improve retrieval precision but increase chunk count and cost; larger chunks reduce count but can dilute relevance.",
  },
  {
    question: "Why does overlap need to be smaller than chunk size?",
    answer:
      "Overlap determines how far each chunk advances past the last. If overlap is greater than or equal to chunk size, the effective step becomes zero or negative and chunking never progresses through the document.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: tool.name,
  description: tool.description,
  path: PATH,
});

export default function RagChunkCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })} />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <RagChunkCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              RAG systems split documents into overlapping chunks so retrieval can return
              focused, relevant passages. The overlap helps preserve context across chunk
              boundaries at the cost of some duplicated content.
            </p>
            <FormulaBlock>
{`effective step = chunk size − overlap
estimated chunks =
  1                                             if total tokens ≤ chunk size
  ceil((total tokens − chunk size) / step) + 1  otherwise`}
            </FormulaBlock>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <aside className="space-y-8">
          <RelatedLinks
            title="Related tools"
            links={getRelatedTools(tool.slug).map((t) => ({ href: `/tools/${t.slug}`, label: t.name }))}
          />
          <RelatedLinks
            title="Related guides"
            links={getArticlesByCategory(tool.category, undefined, 2).map((a) => ({
              href: `/learn/${a.slug}`,
              label: a.title,
            }))}
          />
        </aside>
      </div>
    </Container>
  );
}

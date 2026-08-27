import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ArticleCard } from "@/components/tools/ArticleCard";
import { ARTICLES } from "@/content/learn";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Learn",
  description:
    "Practical guides on LLM tokens, API pricing, context windows, embeddings, RAG chunking, and classification metrics.",
  path: "/learn",
});

export default function LearnPage() {
  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/learn", label: "Learn" }]} />
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Learn</h1>
      <p className="mt-3 max-w-2xl text-base text-muted-foreground">
        Practical explanations behind the numbers our calculators produce.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ARTICLES.map((article) => (
          <ArticleCard key={article.slug} article={article} />
        ))}
      </div>
    </Container>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";
import { ToolCategorySection } from "@/components/tools/ToolCategorySection";
import { ArticleCard } from "@/components/tools/ArticleCard";
import { TOOL_CATEGORIES, getToolsByCategory } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";
import { buildMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/seo/config";

export const metadata: Metadata = buildMetadata({
  title: siteConfig.tagline,
  description: siteConfig.description,
  path: "/",
});

const WHY_ITEMS = [
  { title: "Fast", description: "Results update instantly as you type — no loading states." },
  { title: "No signup", description: "Every tool is free and usable immediately." },
  { title: "Browser-based", description: "Calculations run client-side. Your input stays local." },
  { title: "Transparent formulas", description: "Every result shows the math behind it." },
  { title: "Developer-focused", description: "Built for the calculations engineers actually need." },
];

export default function Home() {
  return (
    <>
      <section className="border-b border-border">
        <Container className="py-20 sm:py-28">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              AI Engineering Toolkit
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Build AI systems with better estimates.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Fast, practical tools for LLM costs, tokens, embeddings, RAG, context windows, and
              machine learning metrics.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/tools">Explore Tools</LinkButton>
              <LinkButton href="/learn" variant="secondary">
                Browse Guides
              </LinkButton>
            </div>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container className="space-y-14">
          {TOOL_CATEGORIES.map((category) => (
            <ToolCategorySection
              key={category.id}
              title={category.name}
              description={category.description}
              tools={getToolsByCategory(category.id)}
            />
          ))}
        </Container>
      </section>

      <section className="border-t border-border bg-muted/40 py-16 sm:py-20">
        <Container>
          <h2 className="text-xl font-semibold text-foreground">Why AIKit?</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {WHY_ITEMS.map((item) => (
              <div key={item.title}>
                <div className="text-sm font-semibold text-foreground">{item.title}</div>
                <p className="mt-1.5 text-sm text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-semibold text-foreground">Learn</h2>
            <Link href="/learn" className="text-sm font-medium text-foreground hover:underline">
              View all guides →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ARTICLES.slice(0, 3).map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

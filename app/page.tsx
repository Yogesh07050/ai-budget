import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";
import { ToolCard } from "@/components/tools/ToolCard";
import { ArticleCard } from "@/components/tools/ArticleCard";
import { BudgetFlowDiagram } from "@/components/marketing/BudgetFlowDiagram";
import { TOOLS } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";
import { buildMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/seo/config";

export const metadata: Metadata = buildMetadata({
  title: siteConfig.tagline,
  description: siteConfig.description,
  path: "/",
});

const POPULAR_TOOL_SLUGS = [
  "llm-cost-calculator",
  "token-calculator",
  "rag-chunk-calculator",
  "embedding-cost-calculator",
  "context-window-calculator",
  "confusion-matrix-calculator",
];

const HOW_IT_WORKS = [
  "Describe your application",
  "Enter expected usage",
  "Select models and infrastructure",
  "Get your estimated budget",
  "Find optimization opportunities",
];

const WHY_ITEMS = [
  { title: "No signup required", description: "Every basic tool and the planner are free to use immediately." },
  { title: "Fast calculations", description: "Results update instantly — no loading states, no waiting." },
  { title: "Transparent assumptions", description: "Every number traces back to a formula and an assumption you can see." },
  { title: "Developer-focused", description: "Built around the numbers engineers actually need to plan with." },
  { title: "Privacy-conscious", description: "Calculators run entirely in your browser — your input stays local." },
  { title: "Estimates you can adjust", description: "Nothing is a black box. Change any assumption and see the number move." },
];

export default function Home() {
  const popularTools = POPULAR_TOOL_SLUGS.map((slug) => TOOLS.find((t) => t.slug === slug)).filter(
    (t): t is (typeof TOOLS)[number] => Boolean(t)
  );

  return (
    <>
      <section className="border-b border-border">
        <Container className="grid grid-cols-1 items-center gap-12 py-20 sm:py-28 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              AI Engineering Budget Planner
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Plan the cost of your AI application before you build it.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Estimate LLM, RAG, embedding, and infrastructure costs in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/planner">Start Planning</LinkButton>
              <LinkButton href="/tools" variant="secondary">
                Explore Tools
              </LinkButton>
            </div>
          </div>
          <BudgetFlowDiagram />
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <h2 className="text-xl font-semibold text-foreground">Popular Tools</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Free, instant calculators — no planner required.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popularTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </Container>
      </section>

      <section className="border-t border-border bg-muted/40 py-16 sm:py-20">
        <Container className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-semibold text-foreground">AI Project Planner</h2>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">
              Tell us what you&apos;re building and how you expect people to use it. AI Budget
              estimates the monthly operating cost and breaks down the major components.
            </p>
            <div className="mt-6">
              <LinkButton href="/planner">Build My AI Budget</LinkButton>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">How it works</h3>
            <ol className="mt-4 space-y-3">
              {HOW_IT_WORKS.map((step, index) => (
                <li key={step} className="flex items-center gap-3 text-sm text-foreground">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-medium text-accent-foreground">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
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

      <section className="border-t border-border bg-muted/40 py-16 sm:py-20">
        <Container>
          <h2 className="text-xl font-semibold text-foreground">Why AI Budget?</h2>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_ITEMS.map((item) => (
              <div key={item.title}>
                <div className="text-sm font-semibold text-foreground">{item.title}</div>
                <p className="mt-1.5 text-sm text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

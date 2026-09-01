import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ToolCard } from "@/components/tools/ToolCard";
import { ArticleCard } from "@/components/tools/ArticleCard";
import { HeroCalculator } from "@/components/marketing/HeroCalculator";
import { TOOLS, NEW_TOOLS } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";
import { TEMPLATES } from "@/content/templates";
import { MODEL_PRICING } from "@/lib/pricing/models";
import { buildMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/seo/config";

export const metadata: Metadata = buildMetadata({
  title: siteConfig.tagline,
  description: siteConfig.description,
  path: "/",
});

const POPULAR_TOOL_SLUGS = [
  "tokenizer-playground",
  "what-can-i-build",
  "agent-cost-calculator",
  "gpu-vram-calculator",
  "vector-database-cost-calculator",
  "prompt-caching-calculator",
];

const HOW_IT_WORKS = [
  "Describe your application",
  "Enter expected usage",
  "Select models and infrastructure",
  "Get your estimated budget",
  "Find optimization opportunities",
];

export default function Home() {
  const popularTools = POPULAR_TOOL_SLUGS.map((slug) =>
    TOOLS.find((t) => t.slug === slug)
  ).filter((t): t is (typeof TOOLS)[number] => Boolean(t));

  const providers = new Set(MODEL_PRICING.map((m) => m.providerName)).size;

  return (
    <>
      <section className="border-b border-border">
        <Container className="grid grid-cols-1 items-center gap-12 py-16 sm:py-20 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              AI Engineering Budget Planner
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Plan the cost of your AI application before you build it.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              {TOOLS.length} free calculators covering tokens, models, RAG, GPUs, and agents —
              with real pricing from {providers} providers. No signup, nothing leaves your browser.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/planner">Start Planning</LinkButton>
              <LinkButton href="/tools" variant="secondary">
                Explore {TOOLS.length} Tools
              </LinkButton>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              Or start from a budget:{" "}
              <Link
                href="/tools/what-can-i-build"
                className="font-medium text-foreground underline underline-offset-2 hover:text-accent"
              >
                what can I build for $500 a month?
              </Link>
            </p>
          </div>

          <HeroCalculator />
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Popular tools</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Free, instant calculators — no planner required.
              </p>
            </div>
            <Link href="/tools" className="text-sm font-medium text-foreground hover:underline">
              All {TOOLS.length} tools →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popularTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </Container>
      </section>

      <section className="border-t border-border bg-muted/40 py-16 sm:py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Start from a template</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Don&apos;t know your token counts? Pick the project that looks like yours.
              </p>
            </div>
            <Link href="/templates" className="text-sm font-medium text-foreground hover:underline">
              All templates →
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TEMPLATES.slice(0, 4).map((template) => (
              <Link
                key={template.slug}
                href={template.href}
                className="group rounded-lg border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
              >
                <div className="text-sm font-semibold text-foreground group-hover:text-accent">
                  {template.name}
                </div>
                <div className="mt-1.5 text-xs text-muted-foreground">{template.ballpark}</div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-semibold text-foreground">AI Budget Planner</h2>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">
              Tell us what you&apos;re building and how you expect people to use it. AI Budget
              estimates the monthly operating cost, breaks it down by component, and shows you
              where the savings are.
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

      {NEW_TOOLS.length > 0 && (
        <section className="border-t border-border bg-muted/40 py-16 sm:py-20">
          <Container>
            <h2 className="text-xl font-semibold text-foreground">Recently added</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              New calculators for the things that actually blow AI budgets.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {NEW_TOOLS.map((tool) => (
                <Link
                  key={tool.slug}
                  href={`/tools/${tool.slug}`}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  {tool.shortName}
                  <Badge className="border-accent/30 bg-accent-soft text-accent">New</Badge>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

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

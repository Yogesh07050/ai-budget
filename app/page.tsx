import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";
import { ToolCard } from "@/components/tools/ToolCard";
import { HeroCalculator } from "@/components/marketing/HeroCalculator";
import { TOOLS } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";
import { TEMPLATES } from "@/content/templates";
import { MODEL_PRICING } from "@/lib/pricing/models";
import { buildMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/seo/config";

export const metadata: Metadata = buildMetadata({
  // The tagline reads well as a headline but ran to 69 characters once the
  // site name was appended, so Google truncated it. This is shorter and
  // leads with the terms the homepage should actually own.
  title: "AI Cost Calculator & Budget Planner",
  description: siteConfig.description,
  path: "/",
});

const POPULAR_TOOL_SLUGS = [
  "tokenizer-playground",
  "what-can-i-build",
  "agent-cost-calculator",
  "invoice-analyzer",
  "gpu-vram-calculator",
  "prompt-caching-calculator",
];

export default function Home() {
  const popularTools = POPULAR_TOOL_SLUGS.map((slug) =>
    TOOLS.find((t) => t.slug === slug)
  ).filter((t): t is (typeof TOOLS)[number] => Boolean(t));

  const providers = new Set(MODEL_PRICING.map((m) => m.providerName)).size;
  const verified = MODEL_PRICING.filter((m) => m.verified).length;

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
              priced against {verified} rates read from {providers} providers&apos; own pricing
              pages. No signup, nothing leaves your browser.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/planner">Start Planning</LinkButton>
              <LinkButton href="/tools" variant="secondary">
                Explore {TOOLS.length} Tools
              </LinkButton>
            </div>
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

      {/* The planner and the templates answer the same question — "I don't know
          my numbers yet" — so they sit together rather than competing for
          attention as two separate card grids. */}
      <section className="border-t border-border bg-muted/40 py-16 sm:py-20">
        <Container className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Don&apos;t know your numbers yet?
            </h2>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">
              The planner takes three steps to a monthly estimate — what you&apos;re building, how
              people will use it, and your budget — with a running total from the first screen and
              a breakdown of where the money goes.
            </p>
            <div className="mt-6">
              <LinkButton href="/planner">Build My AI Budget</LinkButton>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Or start from a project like yours
            </h3>
            <ul className="mt-4 space-y-2">
              {TEMPLATES.slice(0, 5).map((template) => (
                <li key={template.slug}>
                  <Link
                    href={template.href}
                    className="group flex items-baseline justify-between gap-4 rounded-md border border-border bg-card px-4 py-3 transition-colors hover:border-accent"
                  >
                    <span className="text-sm font-medium text-foreground group-hover:text-accent">
                      {template.name}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {template.ballpark}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/templates"
              className="mt-3 inline-block text-sm font-medium text-foreground hover:underline"
            >
              All templates →
            </Link>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Learn the maths</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Every guide explains the formula behind the calculator.
              </p>
            </div>
            <Link href="/learn" className="text-sm font-medium text-foreground hover:underline">
              All guides →
            </Link>
          </div>
          <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-2">
            {ARTICLES.slice(0, 6).map((article) => (
              <li key={article.slug}>
                <Link
                  href={`/learn/${article.slug}`}
                  className="flex items-baseline justify-between gap-4 border-b border-border py-3 text-sm transition-colors hover:text-accent"
                >
                  <span className="text-foreground">{article.title}</span>
                  <span aria-hidden="true" className="shrink-0 text-muted-foreground">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SiteSearch, type SearchEntry } from "@/components/marketing/SiteSearch";
import { buildMetadata } from "@/lib/seo/metadata";
import { TOOLS } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";
import { GLOSSARY } from "@/content/glossary";
import { TEMPLATES } from "@/content/templates";
import { MODEL_TASKS } from "@/content/tasks";
import { providerSlug, providerNames } from "@/lib/pricing/providers";
import { MODEL_PRICING, modelSlug } from "@/lib/pricing/models";
import { formatCompactNumber } from "@/lib/utils/format";

const PATH = "/search";

export const metadata: Metadata = buildMetadata({
  title: "Search — Every Calculator, Guide, and Model",
  description:
    "Browse and filter everything on AI Budget: calculators, guides, model pricing pages, glossary terms, and cost templates.",
  path: PATH,
});

/**
 * A crawlable index of the whole site.
 *
 * ⌘K is faster for people who already know what they want, but a command
 * palette is invisible to search engines and to anyone who doesn't know the
 * shortcut exists. This page renders every entry server-side.
 */
function buildIndex(): SearchEntry[] {
  return [
    ...TOOLS.map((t) => ({
      title: t.name,
      description: t.description,
      href: `/tools/${t.slug}`,
      kind: "Calculator",
    })),
    ...ARTICLES.map((a) => ({
      title: a.title,
      description: a.description,
      href: `/learn/${a.slug}`,
      kind: "Guide",
    })),
    ...MODEL_PRICING.map((m) => ({
      title: `${m.displayName} pricing`,
      description: `${m.providerName} · $${m.inputPricePerMillionTokens} input / $${m.outputPricePerMillionTokens} output per 1M tokens · ${formatCompactNumber(m.contextWindowTokens)} token context`,
      href: `/models/${modelSlug(m)}`,
      kind: "Model",
    })),
    ...MODEL_TASKS.map((t) => ({
      title: `Cheapest model for ${t.name.toLowerCase()}`,
      description: t.description,
      href: `/cheapest-model-for/${t.slug}`,
      kind: "Ranking",
    })),
    ...providerNames().map((name) => ({
      title: `${name} pricing`,
      description: `Every ${name} model we track, with input, output, and cached rates.`,
      href: `/providers/${providerSlug(name)}`,
      kind: "Provider",
    })),
    ...GLOSSARY.map((g) => ({
      title: g.term,
      description: g.definition,
      href: `/glossary#${g.slug}`,
      kind: "Glossary",
    })),
    ...TEMPLATES.map((t) => ({
      title: t.name,
      description: t.summary,
      href: t.href,
      kind: "Template",
    })),
    {
      title: "Models by tier",
      description: "Every LLM we track, grouped by capability tier with input, output, and cached rates.",
      href: "/models",
      kind: "Reference",
    },
    {
      title: "Pricing by provider",
      description: "OpenAI, Anthropic, Google and every other provider, each with its own pricing page.",
      href: "/providers",
      kind: "Reference",
    },
    {
      title: "Methodology",
      description: "How pricing is sourced and verified, and the formula behind every calculator.",
      href: "/methodology",
      kind: "Reference",
    },
    {
      title: "Pricing database",
      description: "Sortable table of every model's input, output, and cached rates.",
      href: "/pricing",
      kind: "Reference",
    },
    {
      title: "AI Budget Planner",
      description: "Guided estimate of an AI application's full monthly operating cost.",
      href: "/planner",
      kind: "Reference",
    },
    {
      title: "Embeddable widgets",
      description: "Drop a working calculator into your own blog or docs with one iframe.",
      href: "/widgets",
      kind: "Reference",
    },
    {
      title: "Pricing API",
      description: "Every rate as CORS-open JSON, free to build on.",
      href: "/api/pricing",
      kind: "Reference",
    },
    {
      title: "Changelog",
      description: "Product updates and recorded model price changes.",
      href: "/changelog",
      kind: "Reference",
    },
  ];
}

export default function SearchPage() {
  const entries = buildIndex();

  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "Search" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Search</h1>
        <p className="mt-3 text-base text-muted-foreground">
          {entries.length} pages — every calculator, guide, model, glossary term, and template.
          Press <kbd className="rounded border border-border px-1.5 py-0.5 font-mono text-xs">⌘K</kbd>{" "}
          anywhere on the site for the same thing, faster.
        </p>
      </div>

      <div className="mt-8">
        <SiteSearch entries={entries} />
      </div>
    </Container>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PricingTable } from "@/components/pricing/PricingTable";
import { InfoBox } from "@/components/ui/InfoBox";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo/metadata";
import { faqPageJsonLd } from "@/lib/seo/structured-data";
import { MODEL_PRICING, PRICING_DISCLAIMER } from "@/lib/pricing/models";
import { EXCHANGE_RATE_LAST_UPDATED } from "@/lib/pricing/currency";

const PATH = "/pricing";

const FAQS = [
  {
    question: "How often is this pricing updated?",
    answer:
      "Each model carries its own last-verified date, shown on its individual page. Verified entries were checked against the provider's official pricing page on that date; unverified entries come from public documentation and have not been re-checked.",
  },
  {
    question: "What does 'unverified' mean?",
    answer:
      "That the rate came from public documentation but has not been confirmed against the provider's own pricing page by us. Unverified rates are excluded from any 'cheapest model' ranking so a community-reported number can never become a headline claim.",
  },
  {
    question: "Why is cached input pricing listed separately?",
    answer:
      "Because it is the single largest cost lever most teams never pull. A cached input token costs roughly 10% of list on Anthropic and 50% on OpenAI, and for workloads with a large stable prefix that changes the economics entirely.",
  },
  {
    question: "Are prices shown in my currency accurate?",
    answer:
      "Providers bill in USD. Other currencies are converted at a single market mid-rate for display only — your actual invoice will use your provider's own conversion on the day.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "LLM Pricing Database — Every Model, Compared",
  description:
    "Input, output, and cached-input pricing for every major LLM, with context windows and tiers. Sortable, filterable, and free.",
  path: PATH,
});

export default function PricingPage() {
  const verifiedCount = MODEL_PRICING.filter((m) => m.verified).length;
  const providers = new Set(MODEL_PRICING.map((m) => m.providerName)).size;

  return (
    <Container className="py-12">
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "Pricing" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          LLM Pricing Database
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          {MODEL_PRICING.length} models across {providers} providers — input, output, and cached
          rates side by side. {verifiedCount} are verified against the provider&apos;s own pricing
          page; the rest are marked unverified.
        </p>
      </div>

      <div className="mt-8">
        <PricingTable />
      </div>

      <div className="mt-8 space-y-4">
        <InfoBox tone="warning">{PRICING_DISCLAIMER}</InfoBox>
        <InfoBox tone="info">
          Currency conversion uses a market mid-rate last updated {EXCHANGE_RATE_LAST_UPDATED}.
          Switch display currency in the header — provider pricing is always quoted in USD.
        </InfoBox>
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-foreground">Put these numbers to work</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { href: "/models", label: "Models by tier", hint: "Frontier, balanced, economy" },
            { href: "/providers", label: "Browse by provider", hint: "OpenAI, Anthropic, Google…" },
            { href: "/compare", label: "Compare models", hint: "Your shortlist, side by side" },
            { href: "/tools/llm-cost-calculator", label: "LLM Cost Calculator", hint: "Cost for your volume" },
            { href: "/tools/what-can-i-build", label: "What can I build?", hint: "Start from a budget" },
            { href: "/tools/prompt-caching-calculator", label: "Caching Savings", hint: "Use those cached rates" },
            { href: "/methodology", label: "Methodology", hint: "How these rates are verified" },
            { href: "/planner", label: "Budget Planner", hint: "Full application estimate" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="group rounded-lg border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
            >
              <div className="text-sm font-semibold text-foreground group-hover:text-accent">
                {link.label}
              </div>
              <div className="mt-1 text-sm text-muted-foreground">{link.hint}</div>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-12">
        <FAQSection items={FAQS} />
      </div>
    </Container>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { buildMetadata } from "@/lib/seo/metadata";
import { MODEL_PRICING, modelSlug, blendedPricePerMillion } from "@/lib/pricing/models";
import { providerSlug } from "@/lib/pricing/providers";
import { formatCompactNumber, formatUSD } from "@/lib/utils/format";
import type { ModelPricing, ModelTier } from "@/lib/types";

const PATH = "/models";

const TIER_ORDER: ModelTier[] = ["frontier", "balanced", "economy"];

const TIER_COPY: Record<ModelTier, { title: string; blurb: string }> = {
  frontier: {
    title: "Frontier models",
    blurb:
      "The most capable models each provider offers, priced accordingly. Worth it where reasoning quality decides whether the output is usable at all.",
  },
  balanced: {
    title: "Balanced models",
    blurb:
      "The workhorses most production traffic should run on — good enough for the large majority of requests at a fraction of frontier pricing.",
  },
  economy: {
    title: "Economy models",
    blurb:
      "Cheapest per token, and genuinely sufficient for classification, extraction, routing, and other high-volume, low-ambiguity work.",
  },
};

export const metadata: Metadata = buildMetadata({
  title: "LLM Pricing by Model",
  description:
    "Every LLM we track with its input, output, and cached-input price, context window, and provider. Each model has a page with a cost calculator.",
  path: PATH,
  og: {
    value: `${MODEL_PRICING.length} models`,
    label: "LLM pricing",
    subtitle: "Input, output, and cached rates for every model",
  },
});

/**
 * The hub for the per-model pages.
 *
 * Model pages were only reachable from the pricing table and the command
 * palette. Grouping them by capability tier gives the section a crawlable
 * entry point and answers the question people actually arrive with — "which
 * of these should I even be looking at?" — before the price comparison.
 */
export default function ModelsPage() {
  const byTier = TIER_ORDER.map((tier) => ({
    tier,
    models: MODEL_PRICING.filter((m) => m.tier === tier).sort(
      (a, b) => blendedPricePerMillion(a) - blendedPricePerMillion(b)
    ),
  })).filter((group) => group.models.length > 0);

  const verified = MODEL_PRICING.filter((m) => m.verified).length;

  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "Models" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          LLM pricing by model
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          All {MODEL_PRICING.length} models we track, grouped by capability tier and sorted
          cheapest first within each. {verified} carry a rate read from the provider&apos;s own
          pricing page; the rest are labelled unverified.
        </p>
      </div>

      <div className="mt-10 space-y-12">
        {byTier.map(({ tier, models }) => (
          <section key={tier}>
            <h2 className="text-xl font-semibold text-foreground">{TIER_COPY[tier].title}</h2>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{TIER_COPY[tier].blurb}</p>

            <DataTable
              className="mt-4"
              rows={models}
              rowKey={(m) => modelSlug(m)}
              caption={`${TIER_COPY[tier].title} pricing`}
              columns={[
                {
                  key: "model",
                  label: "Model",
                  primary: true,
                  render: (m: ModelPricing) => (
                    <>
                      <Link
                        href={`/models/${modelSlug(m)}`}
                        className="font-medium text-foreground hover:text-accent hover:underline"
                      >
                        {m.displayName}
                      </Link>
                      <span className="block text-xs font-normal text-muted-foreground">
                        <Link
                          href={`/providers/${providerSlug(m.providerName)}`}
                          className="hover:text-foreground hover:underline"
                        >
                          {m.providerName}
                        </Link>
                        {!m.verified && " · unverified"}
                      </span>
                    </>
                  ),
                },
                {
                  key: "input",
                  label: "Input / 1M",
                  align: "right",
                  render: (m: ModelPricing) => formatUSD(m.inputPricePerMillionTokens),
                },
                {
                  key: "output",
                  label: "Output / 1M",
                  align: "right",
                  render: (m: ModelPricing) => formatUSD(m.outputPricePerMillionTokens),
                },
                {
                  key: "cached",
                  label: "Cached",
                  align: "right",
                  render: (m: ModelPricing) =>
                    m.cachedInputPricePerMillionTokens !== undefined
                      ? formatUSD(m.cachedInputPricePerMillionTokens)
                      : "—",
                },
                {
                  key: "context",
                  label: "Context",
                  align: "right",
                  render: (m: ModelPricing) => formatCompactNumber(m.contextWindowTokens),
                },
                {
                  key: "modalities",
                  label: "Modalities",
                  hideOnMobile: true,
                  render: (m: ModelPricing) => (
                    <span className="flex flex-wrap gap-1">
                      {m.modalities.map((mod) => (
                        <Badge key={mod}>{mod}</Badge>
                      ))}
                    </span>
                  ),
                },
              ]}
            />
          </section>
        ))}
      </div>

      <section className="mt-12 rounded-lg border border-border bg-muted p-6">
        <h2 className="text-lg font-semibold text-foreground">Put a price against your usage</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          List prices only tell you so much. What matters is the bill for your token volumes and
          your input-to-output ratio.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton href="/tools/llm-cost-calculator">LLM Cost Calculator</LinkButton>
          <LinkButton href="/compare" variant="secondary">
            Compare models
          </LinkButton>
          <LinkButton href="/providers" variant="secondary">
            Browse by provider
          </LinkButton>
        </div>
      </section>
    </Container>
  );
}

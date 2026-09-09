import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { buildMetadata } from "@/lib/seo/metadata";
import { MODEL_PRICING, blendedPricePerMillion } from "@/lib/pricing/models";
import { formatUSD } from "@/lib/utils/format";
import { providerSlug } from "@/lib/pricing/providers";

const PATH = "/providers";

export const metadata: Metadata = buildMetadata({
  title: "AI Model Pricing by Provider",
  description:
    "Compare API pricing across OpenAI, Anthropic, Google, and every other provider we track. Input, output, and cached rates for each model.",
  path: PATH,
  og: {
    value: "By provider",
    label: "AI model pricing",
    subtitle: "OpenAI, Anthropic, Google and more",
  },
});

/**
 * The hub for the per-provider pages.
 *
 * Those pages previously had no inbound link anywhere on the site — they
 * were reachable only through the sitemap and the command palette, which
 * means no internal link equity reached them and most visitors never knew
 * they existed.
 */
export default function ProvidersPage() {
  const providers = [...new Set(MODEL_PRICING.map((m) => m.providerName))]
    .map((name) => {
      const models = MODEL_PRICING.filter((m) => m.providerName === name).sort(
        (a, b) => blendedPricePerMillion(a) - blendedPricePerMillion(b)
      );
      return {
        name,
        slug: providerSlug(name),
        models,
        verified: models.filter((m) => m.verified).length,
        cheapest: models[0],
        priciest: models[models.length - 1],
      };
    })
    // Providers whose rates we have actually confirmed come first: those
    // pages are the ones worth sending a visitor to.
    .sort((a, b) => b.verified - a.verified || b.models.length - a.models.length);

  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "Providers" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          AI model pricing by provider
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          {MODEL_PRICING.length} models across {providers.length} providers. Each provider page
          lists every model we track with its input, output, and cached rates.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {providers.map((p) => (
          <Link
            key={p.slug}
            href={`/providers/${p.slug}`}
            className="group flex flex-col rounded-lg border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base font-semibold text-foreground group-hover:text-accent">
                {p.name}
              </h2>
              {p.verified > 0 ? (
                <Badge className="border-success-border bg-success text-success-foreground">
                  {p.verified} verified
                </Badge>
              ) : (
                <Badge className="border-warning-border bg-warning text-warning-foreground">
                  Unverified
                </Badge>
              )}
            </div>

            <p className="mt-2 flex-1 text-sm text-muted-foreground">
              {p.models.length} model{p.models.length === 1 ? "" : "s"} · from{" "}
              {formatUSD(p.cheapest.inputPricePerMillionTokens)} per 1M input tokens
            </p>

            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-foreground">
              View pricing
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </span>
          </Link>
        ))}
      </div>

      <section className="mt-12 rounded-lg border border-border bg-muted p-6">
        <h2 className="text-lg font-semibold text-foreground">Compare across providers</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Provider pages show list prices. To see what a model actually costs for your workload,
          put your own token volumes against it.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton href="/pricing">Full pricing database</LinkButton>
          <LinkButton href="/compare" variant="secondary">
            Compare models
          </LinkButton>
          <LinkButton href="/tools/llm-cost-calculator" variant="secondary">
            LLM Cost Calculator
          </LinkButton>
        </div>
      </section>
    </Container>
  );
}

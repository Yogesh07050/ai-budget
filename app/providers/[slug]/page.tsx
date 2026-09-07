import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { InfoBox } from "@/components/ui/InfoBox";
import { LinkButton } from "@/components/ui/Button";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo/metadata";
import { faqPageJsonLd } from "@/lib/seo/structured-data";
import {
  MODEL_PRICING,
  EMBEDDING_MODEL_PRICING,
  modelSlug,
  blendedPricePerMillion,
} from "@/lib/pricing/models";
import { formatCompactNumber, formatUSD } from "@/lib/utils/format";

interface Props {
  params: Promise<{ slug: string }>;
}

/** URL-safe slug for a provider, e.g. "Amazon Bedrock" → "amazon-bedrock". */
function providerSlug(providerName: string): string {
  return providerName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function findProvider(slug: string): string | null {
  const names = [...new Set(MODEL_PRICING.map((m) => m.providerName))];
  return names.find((n) => providerSlug(n) === slug) ?? null;
}

export function generateStaticParams() {
  const names = [...new Set(MODEL_PRICING.map((m) => m.providerName))];
  return names.map((n) => ({ slug: providerSlug(n) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const provider = findProvider(slug);
  if (!provider) return {};

  const models = MODEL_PRICING.filter((m) => m.providerName === provider);
  const cheapest = models
    .slice()
    .sort((a, b) => blendedPricePerMillion(a) - blendedPricePerMillion(b))[0];

  return buildMetadata({
    title: `${provider} API Pricing — All Models Compared`,
    description: `Pricing for all ${models.length} ${provider} models: input, output, and cached rates with context windows. Cheapest is ${cheapest.displayName} at $${cheapest.inputPricePerMillionTokens}/1M input tokens.`,
    path: `/providers/${slug}`,
    og: {
      value: `${models.length} models`,
      label: `${provider} pricing`,
      subtitle: `From $${cheapest.inputPricePerMillionTokens}/1M input tokens`,
      badge: provider,
    },
  });
}

export default async function ProviderPage({ params }: Props) {
  const { slug } = await params;
  const provider = findProvider(slug);
  if (!provider) notFound();

  const models = MODEL_PRICING.filter((m) => m.providerName === provider).sort(
    (a, b) => blendedPricePerMillion(a) - blendedPricePerMillion(b)
  );
  const embeddings = EMBEDDING_MODEL_PRICING.filter((e) => e.providerName === provider);

  const cheapest = models[0];
  const priciest = models[models.length - 1];
  const verifiedCount = models.filter((m) => m.verified).length;
  const supportsCaching = models.some((m) => m.cachedInputPricePerMillionTokens !== undefined);

  const faqs = [
    {
      question: `What is the cheapest ${provider} model?`,
      answer: `${cheapest.displayName}, at $${cheapest.inputPricePerMillionTokens} per million input tokens and $${cheapest.outputPricePerMillionTokens} per million output tokens on a blended basis.`,
    },
    {
      question: `Does ${provider} support prompt caching?`,
      answer: supportsCaching
        ? `Yes — cached input tokens are billed at a reduced rate on the models marked with a cached price below. For workloads with a large reusable prefix this is usually the single biggest saving available.`
        : `We have no cached-input rates recorded for ${provider}. Check their documentation directly, since caching support changes frequently.`,
    },
    {
      question: `How current is this ${provider} pricing?`,
      answer: `${verifiedCount} of ${models.length} rates were verified against ${provider}'s own pricing page; each model page shows its verification date. The rest are marked unverified and excluded from cheapest-model claims.`,
    },
  ];

  return (
    <Container className="py-12">
      <JsonLd data={faqPageJsonLd(faqs)} />

      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/pricing", label: "Pricing" },
          { href: "#", label: provider },
        ]}
      />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {provider} API Pricing
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          All {models.length} {provider} models we track, cheapest first. Rates range from{" "}
          {formatUSD(cheapest.inputPricePerMillionTokens)} to{" "}
          {formatUSD(priciest.inputPricePerMillionTokens)} per million input tokens.
        </p>
      </div>

      <div className="mt-8 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted">
            <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-medium">Model</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Input / 1M</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Output / 1M</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Cached</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Context</th>
              <th scope="col" className="px-4 py-3 font-medium">Tier</th>
            </tr>
          </thead>
          <tbody>
            {models.map((m) => (
              <tr key={m.model} className="border-t border-border">
                <th scope="row" className="px-4 py-3 text-left font-normal">
                  <Link
                    href={`/models/${modelSlug(m)}`}
                    className="font-medium text-foreground hover:text-accent hover:underline"
                  >
                    {m.displayName}
                  </Link>
                  <span className="block font-mono text-xs text-muted-foreground">
                    {m.model}
                    {!m.verified && " · unverified"}
                  </span>
                </th>
                <td className="px-4 py-3 text-right tabular-nums text-foreground">
                  {formatUSD(m.inputPricePerMillionTokens)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-foreground">
                  {formatUSD(m.outputPricePerMillionTokens)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                  {m.cachedInputPricePerMillionTokens !== undefined
                    ? formatUSD(m.cachedInputPricePerMillionTokens)
                    : "—"}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                  {formatCompactNumber(m.contextWindowTokens)}
                </td>
                <td className="px-4 py-3">
                  <Badge>{m.tier}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {embeddings.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-semibold text-foreground">
            {provider} embedding models
          </h2>
          <ul className="mt-4 space-y-2">
            {embeddings.map((e) => (
              <li
                key={e.model}
                className="flex flex-wrap items-baseline justify-between gap-3 rounded-md border border-border bg-card p-4 text-sm"
              >
                <span className="font-medium text-foreground">{e.displayName}</span>
                <span className="tabular-nums text-muted-foreground">
                  {formatUSD(e.pricePerMillionTokens)} / 1M tokens · {e.dimensions} dimensions
                  {!e.verified && " · unverified"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8">
        <InfoBox tone="info">
          {verifiedCount} of {models.length} {provider} rates are verified against the
          provider&apos;s own pricing page. Unverified rates are labelled and excluded from
          cheapest-model rankings.
        </InfoBox>
      </div>

      <section className="mt-12 rounded-lg border border-border bg-muted p-6">
        <h2 className="text-lg font-semibold text-foreground">Work out your cost</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Pick a model and put your own token volumes against it, or start from a budget and see
          what it buys.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton href="/tools/llm-cost-calculator">LLM Cost Calculator</LinkButton>
          <LinkButton href="/tools/what-can-i-build" variant="secondary">
            What can I build?
          </LinkButton>
          <LinkButton href="/pricing" variant="secondary">
            Compare all providers
          </LinkButton>
        </div>
      </section>
    </Container>
  );
}

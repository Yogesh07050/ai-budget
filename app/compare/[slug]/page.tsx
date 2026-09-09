import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { InfoBox } from "@/components/ui/InfoBox";
import { LinkButton } from "@/components/ui/Button";
import { JsonLd } from "@/components/seo/JsonLd";
import { ComparisonCostPanel } from "@/components/pricing/ComparisonCostPanel";
import { buildMetadata } from "@/lib/seo/metadata";
import { faqPageJsonLd } from "@/lib/seo/structured-data";
import {
  MODEL_PRICING,
  findModelBySlug,
  modelSlug,
  blendedPricePerMillion,
} from "@/lib/pricing/models";
import { formatCompactNumber, formatUSD } from "@/lib/utils/format";
import type { ModelPricing } from "@/lib/types";

interface Props {
  params: Promise<{ slug: string }>;
}

/** "openai-gpt-4o-vs-anthropic-claude-sonnet-5" → both models. */
function parseSlug(slug: string): { a: ModelPricing; b: ModelPricing } | null {
  const marker = "-vs-";
  const index = slug.indexOf(marker);
  if (index === -1) return null;

  const a = findModelBySlug(slug.slice(0, index));
  const b = findModelBySlug(slug.slice(index + marker.length));
  if (!a || !b || modelSlug(a) === modelSlug(b)) return null;

  return { a, b };
}

/**
 * Pre-renders the high-intent pairs: verified models compared within their own
 * tier. People search "Sonnet vs GPT-4o", not "Opus vs Haiku", and with 20+
 * verified models the full matrix runs to several hundred near-identical
 * pages. Every other combination still resolves — it is rendered on first
 * request instead of at build time. Keep this in step with the same filter in
 * `app/sitemap.ts`.
 */
export function generateStaticParams() {
  const verified = MODEL_PRICING.filter((m) => m.verified);
  const params: { slug: string }[] = [];

  for (const a of verified) {
    for (const b of verified) {
      if (modelSlug(a) === modelSlug(b)) continue;
      if (a.tier !== b.tier) continue;
      params.push({ slug: `${modelSlug(a)}-vs-${modelSlug(b)}` });
    }
  }

  return params;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const parsed = parseSlug(slug);
  if (!parsed) return {};

  const { a, b } = parsed;
  const aBlended = blendedPricePerMillion(a);
  const bBlended = blendedPricePerMillion(b);
  const cheaper = aBlended <= bBlended ? a : b;
  const ratio = Math.max(aBlended, bBlended) / Math.max(Math.min(aBlended, bBlended), 0.0001);

  return buildMetadata({
    title: `${a.displayName} vs ${b.displayName} — Pricing Compared`,
    description: `Side-by-side pricing, context windows, and cost per request for ${a.displayName} and ${b.displayName}. Calculate which is cheaper for your workload.`,
    path: `/compare/${slug}`,
    og: {
      // The verdict is the shareable part, so put it on the card.
      value: `${ratio.toFixed(1)}× cheaper`,
      label: cheaper.displayName,
      title: `${a.displayName} vs ${b.displayName}`,
      subtitle: "Blended cost per million tokens, 3:1 input to output",
      badge: "Comparison",
    },
  });
}

export default async function ComparePage({ params }: Props) {
  const { slug } = await params;
  const parsed = parseSlug(slug);
  if (!parsed) notFound();

  const { a, b } = parsed;
  const aBlended = blendedPricePerMillion(a);
  const bBlended = blendedPricePerMillion(b);
  const cheaper = aBlended <= bBlended ? a : b;
  const ratio = Math.max(aBlended, bBlended) / Math.max(Math.min(aBlended, bBlended), 0.0001);

  const faqs = [
    {
      question: `Is ${a.displayName} or ${b.displayName} cheaper?`,
      answer: `On a blended 3:1 input-to-output basis, ${cheaper.displayName} is cheaper — about ${ratio.toFixed(1)}× less than the other. The exact difference for your workload depends on your input/output ratio, which you can set above.`,
    },
    {
      question: `Which has the larger context window?`,
      answer:
        a.contextWindowTokens === b.contextWindowTokens
          ? `Both handle ${formatCompactNumber(a.contextWindowTokens)} tokens.`
          : `${a.contextWindowTokens > b.contextWindowTokens ? a.displayName : b.displayName} does, at ${formatCompactNumber(Math.max(a.contextWindowTokens, b.contextWindowTokens))} tokens versus ${formatCompactNumber(Math.min(a.contextWindowTokens, b.contextWindowTokens))}.`,
    },
    {
      question: "Does this comparison include quality?",
      answer:
        "No. This is a pricing and specification comparison only. Benchmark both on your own evaluation set before choosing — a cheaper model that needs retries or escalation is not actually cheaper.",
    },
  ];

  return (
    <Container className="py-12">
      <JsonLd data={faqPageJsonLd(faqs)} />

      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/pricing", label: "Pricing" },
          { href: "#", label: `${a.displayName} vs ${b.displayName}` },
        ]}
      />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {a.displayName} vs {b.displayName}
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          {cheaper.displayName} is roughly {ratio.toFixed(1)}× cheaper on a blended token basis.
          Set your own input/output mix below to see which wins for your workload.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[a, b].map((m) => (
          <div
            key={modelSlug(m)}
            className={`rounded-lg border p-5 ${
              m === cheaper ? "border-accent/40 bg-accent-soft" : "border-border bg-card"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{m.providerName}</Badge>
              <Badge>{m.tier}</Badge>
              {!m.verified && (
                <Badge className="border-warning-border bg-warning text-warning-foreground">
                  Unverified
                </Badge>
              )}
            </div>
            <h2 className="mt-3 text-lg font-semibold text-foreground">
              <Link href={`/models/${modelSlug(m)}`} className="hover:text-accent hover:underline">
                {m.displayName}
              </Link>
            </h2>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Input / 1M" value={formatUSD(m.inputPricePerMillionTokens)} />
              <Row label="Output / 1M" value={formatUSD(m.outputPricePerMillionTokens)} />
              <Row
                label="Cached input / 1M"
                value={
                  m.cachedInputPricePerMillionTokens !== undefined
                    ? formatUSD(m.cachedInputPricePerMillionTokens)
                    : "Not offered"
                }
              />
              <Row label="Context window" value={`${formatCompactNumber(m.contextWindowTokens)} tokens`} />
              <Row label="Modalities" value={m.modalities.join(", ")} />
              <Row label="Open weights" value={m.openWeights ? "Yes" : "No"} />
            </dl>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <h2 className="mb-4 text-xl font-semibold text-foreground">Cost for your workload</h2>
        <ComparisonCostPanel a={a} b={b} />
      </div>

      {(!a.verified || !b.verified) && (
        <div className="mt-6">
          <InfoBox tone="warning">
            At least one rate on this page has not been re-checked against the provider&apos;s own
            pricing page. Confirm before making a decision on it.
          </InfoBox>
        </div>
      )}

      <section className="mt-12 rounded-lg border border-border bg-muted p-6">
        <h2 className="text-lg font-semibold text-foreground">Go deeper</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton href="/tools/model-comparison">Compare all models</LinkButton>
          <LinkButton href="/tools/model-router-calculator" variant="secondary">
            Route between them
          </LinkButton>
          <LinkButton href="/pricing" variant="secondary">
            Full pricing database
          </LinkButton>
        </div>
      </section>
    </Container>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border/60 pb-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums text-foreground">{value}</dd>
    </div>
  );
}

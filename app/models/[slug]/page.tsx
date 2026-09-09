import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { InfoBox } from "@/components/ui/InfoBox";
import { LinkButton } from "@/components/ui/Button";
import { JsonLd } from "@/components/seo/JsonLd";
import { ModelCostPreview } from "@/components/pricing/ModelCostPreview";
import { CompareToggle } from "@/components/pricing/CompareTray";
import { buildMetadata } from "@/lib/seo/metadata";
import { faqPageJsonLd } from "@/lib/seo/structured-data";
import {
  MODEL_PRICING,
  findModelBySlug,
  modelSlug,
  modelKey,
  blendedPricePerMillion,
  UNVERIFIED_DISCLAIMER,
} from "@/lib/pricing/models";
import { formatCompactNumber, formatNumber, formatUSD } from "@/lib/utils/format";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return MODEL_PRICING.map((m) => ({ slug: modelSlug(m) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const model = findModelBySlug(slug);
  if (!model) return {};

  return buildMetadata({
    title: `${model.displayName} Pricing & Cost Calculator`,
    description: `${model.displayName} costs $${model.inputPricePerMillionTokens} per million input tokens and $${model.outputPricePerMillionTokens} per million output tokens, with a ${formatCompactNumber(model.contextWindowTokens)} token context window. Calculate your cost.`,
    path: `/models/${slug}`,
    og: {
      // Lead the share card with the price, not the model name — the price is
      // what makes someone click.
      value: `$${model.inputPricePerMillionTokens} / $${model.outputPricePerMillionTokens}`,
      label: "Per 1M tokens · in / out",
      title: model.displayName,
      subtitle: `${model.providerName} · ${formatCompactNumber(model.contextWindowTokens)} token context${model.verified ? "" : " · unverified rate"}`,
      badge: model.providerName,
    },
  });
}

export default async function ModelPage({ params }: Props) {
  const { slug } = await params;
  const model = findModelBySlug(slug);
  if (!model) notFound();

  // Rank against every other model so the page can say where this one sits.
  const ranked = MODEL_PRICING.slice().sort(
    (a, b) => blendedPricePerMillion(a) - blendedPricePerMillion(b)
  );
  const rank = ranked.findIndex((m) => modelSlug(m) === slug) + 1;

  const alternatives = MODEL_PRICING.filter(
    (m) => modelSlug(m) !== slug && m.tier === model.tier
  ).slice(0, 4);

  const cheaper = MODEL_PRICING.filter(
    (m) => modelSlug(m) !== slug && blendedPricePerMillion(m) < blendedPricePerMillion(model)
  ).sort((a, b) => blendedPricePerMillion(b) - blendedPricePerMillion(a))[0];

  const faqs = [
    {
      question: `How much does ${model.displayName} cost?`,
      answer: `${model.displayName} is priced at $${model.inputPricePerMillionTokens} per million input tokens and $${model.outputPricePerMillionTokens} per million output tokens${model.cachedInputPricePerMillionTokens !== undefined ? `, with cached input at $${model.cachedInputPricePerMillionTokens} per million` : ""}.`,
    },
    {
      question: `What is ${model.displayName}'s context window?`,
      answer: `${formatNumber(model.contextWindowTokens)} tokens${model.maxOutputTokens ? `, with a maximum output of ${formatNumber(model.maxOutputTokens)} tokens` : ""}.`,
    },
    {
      question: `Is ${model.displayName} good value?`,
      answer: cheaper
        ? `It ranks ${rank} of ${MODEL_PRICING.length} models by blended price in our database. ${cheaper.displayName} is the next cheapest option if cost is your main constraint.`
        : `It is the cheapest model in our database on a blended input/output basis.`,
    },
  ];

  return (
    <Container className="py-12">
      <JsonLd data={faqPageJsonLd(faqs)} />

      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/pricing", label: "Pricing" },
          { href: "#", label: model.displayName },
        ]}
      />

      <div className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{model.providerName}</Badge>
          <Badge>{model.tier}</Badge>
          {model.openWeights && <Badge>Open weights</Badge>}
          {model.verified ? (
            <Badge className="border-success-border bg-success text-success-foreground">
              Verified {model.lastUpdated}
            </Badge>
          ) : (
            <Badge className="border-warning-border bg-warning text-warning-foreground">
              Unverified rate
            </Badge>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {model.displayName} Pricing
          </h1>
          <CompareToggle modelKey={modelKey(model)} label={model.displayName} />
        </div>
        <p className="mt-3 max-w-2xl text-base text-muted-foreground">
          {model.displayName} from {model.providerName} — {formatUSD(model.inputPricePerMillionTokens)}{" "}
          per million input tokens, {formatUSD(model.outputPricePerMillionTokens)} per million
          output tokens, {formatCompactNumber(model.contextWindowTokens)} token context window.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Spec label="Input / 1M tokens" value={formatUSD(model.inputPricePerMillionTokens)} />
        <Spec label="Output / 1M tokens" value={formatUSD(model.outputPricePerMillionTokens)} />
        <Spec
          label="Cached input / 1M"
          value={
            model.cachedInputPricePerMillionTokens !== undefined
              ? formatUSD(model.cachedInputPricePerMillionTokens)
              : "Not offered"
          }
        />
        <Spec label="Context window" value={`${formatCompactNumber(model.contextWindowTokens)} tokens`} />
      </div>

      <div className="mt-8">
        <h2 className="mb-4 text-xl font-semibold text-foreground">
          What {model.displayName} costs for your workload
        </h2>
        <ModelCostPreview model={model} />
      </div>

      {model.notes && (
        <div className="mt-6">
          <InfoBox tone="info">{model.notes}</InfoBox>
        </div>
      )}

      {!model.verified && (
        <div className="mt-6">
          <InfoBox tone="warning">{UNVERIFIED_DISCLAIMER}</InfoBox>
        </div>
      )}

      <div className="mt-6">
        <InfoBox tone="info">
          Rate recorded {model.lastUpdated} from{" "}
          <a href={model.source} target="_blank" rel="noreferrer" className="underline">
            {model.providerName}&apos;s pricing page
          </a>
          . Providers change pricing without notice — confirm before committing.
        </InfoBox>
      </div>

      {alternatives.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-foreground">
            Compare {model.displayName} with
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {alternatives.map((alt) => (
              <Link
                key={modelSlug(alt)}
                href={`/compare/${modelSlug(model)}-vs-${modelSlug(alt)}`}
                className="group rounded-lg border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
              >
                <div className="text-sm font-semibold text-foreground group-hover:text-accent">
                  {model.displayName} vs {alt.displayName}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                  {formatUSD(alt.inputPricePerMillionTokens)} /{" "}
                  {formatUSD(alt.outputPricePerMillionTokens)} per 1M ·{" "}
                  {alt.providerName}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-12 rounded-lg border border-border bg-muted p-6">
        <h2 className="text-lg font-semibold text-foreground">Plan a full budget</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Model pricing is only part of an AI application&apos;s bill. The planner adds
          embeddings, vector storage, and infrastructure to give you a monthly total.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton href={`/planner?model=${model.provider}:${model.model}`}>
            Plan with {model.displayName}
          </LinkButton>
          <LinkButton href="/pricing" variant="secondary">
            All model prices
          </LinkButton>
        </div>
      </section>
    </Container>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold tabular-nums text-foreground">{value}</div>
    </div>
  );
}

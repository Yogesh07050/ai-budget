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
import { VECTOR_DB_PRICING, INFRA_PRICING_DISCLAIMER } from "@/lib/pricing/infrastructure";
import { compareVectorDbs } from "@/lib/calculations/vector-db";
import { formatUSD } from "@/lib/utils/format";
import type { VectorDbPricing } from "@/lib/types";

interface Props {
  params: Promise<{ slug: string }>;
}

/** A representative mid-size workload, so both pages quote the same basis. */
const REFERENCE = { vectorCount: 1_000_000, dimensions: 1536, queriesPerMonth: 1_000_000 };

function parseSlug(slug: string): { a: VectorDbPricing; b: VectorDbPricing } | null {
  const marker = "-vs-";
  const index = slug.indexOf(marker);
  if (index === -1) return null;

  const a = VECTOR_DB_PRICING.find((db) => db.id === slug.slice(0, index));
  const b = VECTOR_DB_PRICING.find((db) => db.id === slug.slice(index + marker.length));
  if (!a || !b || a.id === b.id) return null;

  return { a, b };
}

export function generateStaticParams() {
  const params: { slug: string }[] = [];
  for (const a of VECTOR_DB_PRICING) {
    for (const b of VECTOR_DB_PRICING) {
      if (a.id === b.id) continue;
      params.push({ slug: `${a.id}-vs-${b.id}` });
    }
  }
  return params;
}

function costFor(db: VectorDbPricing): number {
  return compareVectorDbs(REFERENCE).find((r) => r.db.id === db.id)?.totalMonthlyUsd ?? 0;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const parsed = parseSlug(slug);
  if (!parsed) return {};

  const { a, b } = parsed;
  const cheaper = costFor(a) <= costFor(b) ? a : b;

  return buildMetadata({
    title: `${a.name} vs ${b.name} — Cost Compared`,
    description: `Monthly cost, pricing model, and free tiers for ${a.name} and ${b.name} at 1M vectors. ${cheaper.name} is cheaper at this scale.`,
    path: `/compare/vector-db/${slug}`,
    og: {
      value: cheaper.name,
      label: "Cheaper at 1M vectors",
      title: `${a.name} vs ${b.name}`,
      subtitle: "Vector database cost comparison",
      badge: "Comparison",
    },
  });
}

export default async function VectorDbComparePage({ params }: Props) {
  const { slug } = await params;
  const parsed = parseSlug(slug);
  if (!parsed) notFound();

  const { a, b } = parsed;
  const rows = compareVectorDbs(REFERENCE);
  const aCost = rows.find((r) => r.db.id === a.id)!;
  const bCost = rows.find((r) => r.db.id === b.id)!;
  const cheaper = aCost.totalMonthlyUsd <= bCost.totalMonthlyUsd ? aCost : bCost;
  const difference = Math.abs(aCost.totalMonthlyUsd - bCost.totalMonthlyUsd);

  const faqs = [
    {
      question: `Is ${a.name} or ${b.name} cheaper?`,
      answer: `At one million 1536-dimension vectors with a million queries a month, ${cheaper.db.name} costs about ${formatUSD(cheaper.totalMonthlyUsd)} versus ${formatUSD(cheaper.db.id === a.id ? bCost.totalMonthlyUsd : aCost.totalMonthlyUsd)} — a difference of roughly ${formatUSD(difference)} a month. The gap changes with vector count and dimensions, so check your own numbers.`,
    },
    {
      question: "What is the difference between managed and self-hosted?",
      answer:
        "Managed services bill a monthly fee and run the infrastructure for you. Self-hosted options are free as software but cost whatever the instance holding the index costs, plus your team's time to run it. Below a few million vectors, self-hosted pgvector on a database you already operate is usually cheapest by a wide margin.",
    },
    {
      question: "Are these prices exact?",
      answer:
        "No — they are planning estimates. Vector databases price on pods, replicas, read units, and committed-use discounts that a single number cannot capture. Use this to shortlist, then confirm with each vendor's own calculator.",
    },
  ];

  return (
    <Container className="py-12">
      <JsonLd data={faqPageJsonLd(faqs)} />

      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/tools/vector-database-cost-calculator", label: "Vector DB costs" },
          { href: "#", label: `${a.name} vs ${b.name}` },
        ]}
      />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {a.name} vs {b.name}
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          At one million 1536-dimension vectors, {cheaper.db.name} costs about{" "}
          {formatUSD(difference)} less per month. Both are compared on the same basis below.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[aCost, bCost].map((row) => (
          <div
            key={row.db.id}
            className={`rounded-lg border p-5 ${
              row.db.id === cheaper.db.id
                ? "border-accent/40 bg-accent-soft"
                : "border-border bg-card"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{row.db.model}</Badge>
              {row.db.freeTier && <Badge>Free tier</Badge>}
            </div>
            <h2 className="mt-3 text-lg font-semibold text-foreground">{row.db.name}</h2>
            <div className="mt-3 text-3xl font-bold tabular-nums text-foreground">
              {formatUSD(row.totalMonthlyUsd)}
              <span className="text-sm font-normal text-muted-foreground"> / month</span>
            </div>
            <dl className="mt-4 space-y-2 text-sm">
              <Row label="Base fee" value={formatUSD(row.baseCostUsd)} />
              <Row label="Storage" value={formatUSD(row.storageCostUsd)} />
              <Row label="Queries" value={formatUSD(row.queryCostUsd)} />
              {row.db.freeTier && <Row label="Free tier" value={row.db.freeTier} />}
            </dl>
            {row.db.notes && (
              <p className="mt-3 text-xs text-muted-foreground">{row.db.notes}</p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-8">
        <InfoBox tone="warning">{INFRA_PRICING_DISCLAIMER}</InfoBox>
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-foreground">All vector databases at this scale</h2>
        <ul className="mt-4 space-y-2">
          {rows.map((row) => (
            <li
              key={row.db.id}
              className="flex flex-wrap items-baseline justify-between gap-3 rounded-md border border-border bg-card p-4 text-sm"
            >
              <span className="font-medium text-foreground">{row.db.name}</span>
              <span className="tabular-nums text-muted-foreground">
                {formatUSD(row.totalMonthlyUsd)} / month
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-foreground">Other comparisons</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {VECTOR_DB_PRICING.filter((db) => db.id !== a.id && db.id !== b.id)
            .slice(0, 6)
            .map((db) => (
              <Link
                key={db.id}
                href={`/compare/vector-db/${a.id}-vs-${db.id}`}
                className="group rounded-lg border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
              >
                <div className="text-sm font-semibold text-foreground group-hover:text-accent">
                  {a.name} vs {db.name}
                </div>
              </Link>
            ))}
        </div>
      </section>

      <section className="mt-12 rounded-lg border border-border bg-muted p-6">
        <h2 className="text-lg font-semibold text-foreground">Use your own numbers</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Vector count and dimensions change this comparison substantially. Put yours in.
        </p>
        <div className="mt-4">
          <LinkButton href="/tools/vector-database-cost-calculator">
            Vector Database Calculator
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

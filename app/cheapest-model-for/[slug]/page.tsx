import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { InfoBox } from "@/components/ui/InfoBox";
import { LinkButton } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo/metadata";
import { faqPageJsonLd } from "@/lib/seo/structured-data";
import { MODEL_TASKS, findTask } from "@/content/tasks";
import { MODEL_PRICING, modelSlug } from "@/lib/pricing/models";
import { formatCompactNumber, formatUSD } from "@/lib/utils/format";
import type { ModelPricing, ModelTier } from "@/lib/types";

interface Props {
  params: Promise<{ slug: string }>;
}

const TIER_RANK: Record<ModelTier, number> = { economy: 0, balanced: 1, frontier: 2 };

export function generateStaticParams() {
  return MODEL_TASKS.map((t) => ({ slug: t.slug }));
}

/** Monthly cost of this task's request shape on a given model. */
function monthlyCost(m: ModelPricing, inputTokens: number, outputTokens: number, requests: number) {
  return (
    ((inputTokens * m.inputPricePerMillionTokens + outputTokens * m.outputPricePerMillionTokens) /
      1_000_000) *
    requests
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const task = findTask(slug);
  if (!task) return {};

  const winner = rank(task).recommended;

  return buildMetadata({
    title: `Cheapest Model for ${task.name} (${new Date().getFullYear()})`,
    description: `${task.description} Ranked by real cost for a ${formatCompactNumber(task.inputTokens)}-in / ${formatCompactNumber(task.outputTokens)}-out request shape. Currently ${winner?.model.displayName ?? "—"} leads on price.`,
    path: `/cheapest-model-for/${slug}`,
    og: {
      value: winner?.model.displayName ?? "—",
      label: `Cheapest for ${task.name.toLowerCase()}`,
      subtitle: winner
        ? `${formatUSD(winner.costUsd)} / month at ${formatCompactNumber(task.requestsPerMonth)} requests`
        : undefined,
      badge: "Ranking",
    },
  });
}

/**
 * Ranks models for a task.
 *
 * Only source-verified rates are eligible to be *recommended* — an
 * unverified number must never drive a "cheapest" claim — but unverified
 * models still appear in the table, labelled, so the page isn't misleadingly
 * sparse. Models below the task's minimum tier are shown separately, because
 * the cheapest model overall is often the wrong answer for the job.
 */
function rank(task: ReturnType<typeof findTask> & object) {
  const rows = MODEL_PRICING.map((model) => ({
    model,
    costUsd: monthlyCost(model, task.inputTokens, task.outputTokens, task.requestsPerMonth),
    underpowered: TIER_RANK[model.tier] < TIER_RANK[task.minimumTier],
  })).sort((a, b) => a.costUsd - b.costUsd);

  const suitable = rows.filter((r) => !r.underpowered);
  const recommended = suitable.find((r) => r.model.verified) ?? suitable[0] ?? null;

  return { rows, suitable, recommended };
}

export default async function CheapestModelPage({ params }: Props) {
  const { slug } = await params;
  const task = findTask(slug);
  if (!task) notFound();

  const { rows, recommended } = rank(task);
  const cheapestOverall = rows[0];
  const showsUnderpowered = cheapestOverall && cheapestOverall.underpowered;

  const faqs = [
    {
      question: `What is the cheapest model for ${task.name.toLowerCase()}?`,
      answer: recommended
        ? `${recommended.model.displayName} from ${recommended.model.providerName}, at roughly ${formatUSD(recommended.costUsd)} a month for ${formatCompactNumber(task.requestsPerMonth)} requests of ${formatCompactNumber(task.inputTokens)} input and ${formatCompactNumber(task.outputTokens)} output tokens. Cheaper models exist but fall below the capability this task usually needs.`
        : "No verified pricing is currently available for this task shape.",
    },
    {
      question: "Why does the ranking change between tasks?",
      answer:
        "Because input and output are priced differently — output usually costs three to five times more. A model with cheap input and expensive output wins on summarization and loses on content generation. Ranking without a request shape is meaningless, which is why each task here has its own.",
    },
    {
      question: "Should I just pick the cheapest one?",
      answer:
        "Only if quality is genuinely equivalent for your workload. A cheaper model that needs a retry, produces an answer a human must fix, or escalates to support costs more than the one that got it right. Use this to shortlist on budget, then evaluate on your own test set.",
    },
  ];

  return (
    <Container className="py-12">
      <JsonLd data={faqPageJsonLd(faqs)} />

      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/pricing", label: "Pricing" },
          { href: "#", label: `Cheapest for ${task.name}` },
        ]}
      />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Cheapest model for {task.headline}
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          {task.description} Ranked by actual monthly cost at{" "}
          {formatCompactNumber(task.inputTokens)} input and{" "}
          {formatCompactNumber(task.outputTokens)} output tokens per request,{" "}
          {formatCompactNumber(task.requestsPerMonth)} requests a month.
        </p>
      </div>

      {recommended && (
        <div className="mt-8 rounded-lg border border-accent/30 bg-accent-soft p-6">
          <div className="text-xs font-medium uppercase tracking-wide text-accent">
            Best value for this workload
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
            {recommended.model.displayName}
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            {formatUSD(recommended.costUsd)} per month · {recommended.model.providerName} ·{" "}
            {formatUSD(recommended.model.inputPricePerMillionTokens)} in /{" "}
            {formatUSD(recommended.model.outputPricePerMillionTokens)} out per 1M
          </div>
          <div className="mt-4">
            <LinkButton href={`/models/${modelSlug(recommended.model)}`}>
              See {recommended.model.displayName} pricing
            </LinkButton>
          </div>
        </div>
      )}

      <div className="mt-8">
        <InfoBox tone="info">{task.guidance}</InfoBox>
      </div>

      <DataTable
        className="mt-8"
        rows={rows}
        rowKey={(r) => `${r.model.provider}-${r.model.model}`}
        caption={`Model cost ranking for ${task.name}`}
        columns={[
          {
            key: "model",
            label: "Model",
            primary: true,
            render: (r) => (
              <>
                <Link
                  href={`/models/${modelSlug(r.model)}`}
                  className="font-medium text-foreground hover:text-accent hover:underline"
                >
                  {r.model.displayName}
                </Link>
                <span className="block text-xs font-normal text-muted-foreground">
                  {r.model.providerName}
                  {!r.model.verified && " · unverified"}
                  {r.underpowered && " · likely under-powered for this task"}
                </span>
              </>
            ),
          },
          {
            key: "monthly",
            label: "Monthly cost",
            align: "right",
            render: (r) => formatUSD(r.costUsd),
          },
          {
            key: "per-request",
            label: "Per request",
            align: "right",
            render: (r) => formatUSD(r.costUsd / task.requestsPerMonth),
          },
          {
            key: "tier",
            label: "Tier",
            hideOnMobile: true,
            render: (r) => <Badge>{r.model.tier}</Badge>,
          },
        ]}
      />

      {showsUnderpowered && recommended && cheapestOverall.model !== recommended.model && (
        <div className="mt-6">
          <InfoBox tone="warning">
            {cheapestOverall.model.displayName} is cheaper still at{" "}
            {formatUSD(cheapestOverall.costUsd)}/month, but sits below the capability tier this
            task usually needs. It is worth testing — just not worth assuming.
          </InfoBox>
        </div>
      )}

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-foreground">Other tasks</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODEL_TASKS.filter((t) => t.slug !== task.slug).map((t) => (
            <Link
              key={t.slug}
              href={`/cheapest-model-for/${t.slug}`}
              className="group rounded-lg border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
            >
              <div className="text-sm font-semibold text-foreground group-hover:text-accent">
                Cheapest for {t.name.toLowerCase()}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{t.description}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-lg border border-border bg-muted p-6">
        <h2 className="text-lg font-semibold text-foreground">Run your own numbers</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          This ranking assumes one request shape. Yours will differ — put your real token counts
          in and see whether the order holds.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton href={`/tools/${task.relatedToolSlug}`}>
            Open the {task.relatedToolSlug.replace(/-/g, " ")}
          </LinkButton>
          <LinkButton href="/pricing" variant="secondary">
            Full pricing database
          </LinkButton>
        </div>
      </section>
    </Container>
  );
}

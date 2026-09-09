import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { MultiCompare } from "@/components/pricing/MultiCompare";
import { LinkButton } from "@/components/ui/Button";
import { buildMetadata } from "@/lib/seo/metadata";
import { MODEL_TASKS } from "@/content/tasks";

const PATH = "/compare";

export const metadata: Metadata = buildMetadata({
  title: "Compare Models Side by Side",
  description:
    "Compare the monthly cost of several LLMs against your own workload at once — not just two at a time.",
  path: PATH,
  og: {
    value: "Side by side",
    label: "Compare models",
    subtitle: "Your shortlist, your workload, one table",
  },
});

export default function ComparePage() {
  return (
    <Container className="py-12">
      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/pricing", label: "Pricing" },
          { href: "#", label: "Compare" },
        ]}
      />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Compare models
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Set your request shape once and see what every model on your shortlist would cost.
          Add models from the pricing database or any model page.
        </p>
      </div>

      <div className="mt-8">
        <MultiCompare />
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-semibold text-foreground">
          Not sure what shape your workload is?
        </h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          These rankings use a typical request shape for each kind of task.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MODEL_TASKS.slice(0, 4).map((t) => (
            <Link
              key={t.slug}
              href={`/cheapest-model-for/${t.slug}`}
              className="group rounded-lg border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
            >
              <div className="text-sm font-semibold text-foreground group-hover:text-accent">
                Cheapest for {t.name.toLowerCase()}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-lg border border-border bg-muted p-6">
        <h2 className="text-lg font-semibold text-foreground">Build a full budget</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Model choice is one line of an AI bill. The planner adds embeddings, vector storage,
          and infrastructure.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton href="/planner">Open the planner</LinkButton>
          <LinkButton href="/pricing" variant="secondary">
            Pricing database
          </LinkButton>
        </div>
      </section>
    </Container>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { buildMetadata } from "@/lib/seo/metadata";
import { TEMPLATES } from "@/content/templates";

const PATH = "/templates";

export const metadata: Metadata = buildMetadata({
  title: "AI Cost Templates — Pre-Filled Scenarios",
  description:
    "Start from a project that looks like yours: support chatbot, RAG Q&A, coding agent, voice assistant, self-hosted Llama, and more — each with a pre-filled cost calculator.",
  path: PATH,
});

export default function TemplatesPage() {
  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "Templates" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Cost templates
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          You probably don&apos;t know your token counts yet — but you know what you&apos;re
          building. Pick the closest scenario and land on a calculator that&apos;s already filled
          in.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {TEMPLATES.map((template) => (
          <Link
            key={template.slug}
            href={template.href}
            className="group flex flex-col rounded-lg border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md hover:shadow-accent/5"
          >
            <h2 className="text-base font-semibold text-foreground group-hover:text-accent">
              {template.name}
            </h2>
            <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{template.summary}</p>

            <div className="mt-3 text-sm font-medium tabular-nums text-foreground">
              {template.ballpark}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {template.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </div>

            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-foreground">
              Open pre-filled
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </span>
          </Link>
        ))}
      </div>

      <section className="mt-12 rounded-lg border border-border bg-muted p-6">
        <h2 className="text-lg font-semibold text-foreground">
          Nothing here matches what you&apos;re building?
        </h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          The planner walks you through it step by step and produces a full monthly estimate with a
          low/expected/high range, a cost breakdown, and optimization suggestions.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton href="/planner">Start the planner</LinkButton>
          <LinkButton href="/tools" variant="secondary">
            Browse all tools
          </LinkButton>
        </div>
      </section>
    </Container>
  );
}

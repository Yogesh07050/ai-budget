import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { InfoBox } from "@/components/ui/InfoBox";
import { buildMetadata } from "@/lib/seo/metadata";
import { CHANGELOG } from "@/content/changelog";

const PATH = "/changelog";

const KIND_STYLES = {
  feature: "border-info-border bg-info text-info-foreground",
  pricing: "border-success-border bg-success text-success-foreground",
  fix: "border-warning-border bg-warning text-warning-foreground",
} as const;

const KIND_LABELS = {
  feature: "New",
  pricing: "Pricing",
  fix: "Fix",
} as const;

export const metadata: Metadata = buildMetadata({
  title: "Changelog — Product & Model Pricing Updates",
  description:
    "What changed on AI Budget, and when provider model pricing moved. Updated whenever a rate in the pricing database changes.",
  path: PATH,
});

export default function ChangelogPage() {
  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "Changelog" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Changelog</h1>
        <p className="mt-3 text-base text-muted-foreground">
          Product updates and model pricing changes. Provider rates move without notice — this is
          where those moves get recorded.
        </p>
      </div>

      <ol className="mt-10 space-y-8">
        {CHANGELOG.map((entry, index) => (
          <li key={`${entry.date}-${index}`} className="relative border-l border-border pl-6">
            <span
              aria-hidden="true"
              className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent"
            />
            <div className="flex flex-wrap items-center gap-2">
              <time dateTime={entry.date} className="text-xs tabular-nums text-muted-foreground">
                {entry.date}
              </time>
              <Badge className={KIND_STYLES[entry.kind]}>{KIND_LABELS[entry.kind]}</Badge>
            </div>
            <h2 className="mt-2 text-base font-semibold text-foreground">{entry.title}</h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{entry.description}</p>
          </li>
        ))}
      </ol>

      <div className="mt-12">
        <InfoBox tone="info">
          Spotted a price that has changed, or one we have wrong? Every model page links to the
          provider&apos;s official pricing page — tell us via the{" "}
          <a href="/contact" className="underline">
            contact page
          </a>{" "}
          and we&apos;ll verify and update it.
        </InfoBox>
      </div>
    </Container>
  );
}

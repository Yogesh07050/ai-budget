import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { EmbedBuilder } from "@/components/marketing/EmbedBuilder";
import { InfoBox } from "@/components/ui/InfoBox";
import { buildMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/seo/config";

const PATH = "/widgets";

export const metadata: Metadata = buildMetadata({
  title: "Embeddable Calculator Widgets",
  description:
    "Drop a working AI cost calculator into your blog, docs, or internal wiki with one iframe. Free, no attribution required beyond the built-in link.",
  path: PATH,
  og: {
    value: "<iframe>",
    label: "Embed a calculator",
    subtitle: "Free widgets for your blog, docs, or wiki",
  },
});

export default function WidgetsPage() {
  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "Widgets" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Embeddable widgets
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Writing about AI costs? Drop a working calculator into the page instead of a static
          table that goes stale. One iframe, no script tag, no signup.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_300px]">
        <EmbedBuilder />

        <aside className="space-y-6">
          <div className="rounded-lg border border-border bg-muted p-5">
            <h2 className="text-sm font-semibold text-foreground">Notes</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Widgets follow the visitor&apos;s light/dark preference automatically.</li>
              <li>Pricing updates on our side flow through — your embed never goes stale.</li>
              <li>Everything runs client-side; no data is collected from your readers.</li>
              <li>Free to use commercially. The small &ldquo;Powered by&rdquo; link is the only ask.</li>
            </ul>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <h2 className="text-sm font-semibold text-foreground">Prefer raw data?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              The full pricing database is available as CORS-open JSON — build your own thing with
              it.
            </p>
            <Link
              href="/api/pricing"
              className="mt-3 inline-block text-sm font-medium text-foreground underline underline-offset-2 hover:text-accent"
            >
              {siteConfig.url}/api/pricing →
            </Link>
          </div>
        </aside>
      </div>

      <div className="mt-10 max-w-2xl">
        <InfoBox tone="info">
          Want a widget for a calculator that isn&apos;t listed?{" "}
          <Link href="/contact" className="underline">
            Ask
          </Link>{" "}
          — most of the tools can be made embeddable with very little work.
        </InfoBox>
      </div>
    </Container>
  );
}

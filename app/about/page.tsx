import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { InfoBox } from "@/components/ui/InfoBox";
import { LinkButton } from "@/components/ui/Button";
import { buildMetadata } from "@/lib/seo/metadata";
import { MODEL_PRICING } from "@/lib/pricing/models";
import { TOOLS } from "@/lib/tools";

const PATH = "/about";

export const metadata: Metadata = buildMetadata({
  title: "About AI Budget",
  description:
    "Why AI Budget exists, how its pricing data is verified, how the calculations work, and why everything is free.",
  path: PATH,
});

export default function AboutPage() {
  const verified = MODEL_PRICING.filter((m) => m.verified).length;

  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "About" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          About AI Budget
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          A free set of calculators for working out what an AI application costs before you build
          it — and for finding out where the money is going once you have.
        </p>
      </div>

      <div className="prose-guide mt-10 max-w-2xl space-y-6">
        <section>
          <h2>Why this exists</h2>
          <p>
            Estimating the cost of an AI feature is unreasonably hard. Pricing is quoted per
            million tokens, but nobody thinks in tokens. Costs arrive from several directions at
            once — model calls, embeddings, vector storage, hosting — and the tools that would tell
            you are scattered across provider documentation, blog posts, and spreadsheets.
          </p>
          <p>
            AI Budget puts them in one place, shows the formula behind every number, and lets you
            change any assumption and watch the total move.
          </p>
        </section>

        <section>
          <h2>How pricing is handled</h2>
          <p>
            Every rate in the database carries a source URL and the date it was recorded, and one
            of two states:
          </p>
          <ul>
            <li>
              <strong>Verified</strong> — the number was read off the provider&apos;s own pricing
              page on the date shown. {verified} of {MODEL_PRICING.length} models are in this
              state.
            </li>
            <li>
              <strong>Unverified</strong> — the number comes from public documentation but has not
              been re-checked by us. These are labelled everywhere they appear and are excluded
              from any &ldquo;cheapest model&rdquo; ranking, so a community-reported figure can
              never quietly become a headline claim.
            </li>
          </ul>
          <p>
            If a number cannot be verified against an official source, we leave the previous
            verified value and flag it rather than guessing. Provider pricing changes without
            notice; the <Link href="/changelog">changelog</Link> records when it moves.
          </p>
        </section>

        <section>
          <h2>How the calculations work</h2>
          <p>
            Every calculator runs entirely in your browser. There is no backend, no account, and
            nothing you type is transmitted anywhere — including the text you paste into the
            tokenizer, which is processed locally against a vocabulary downloaded to your device.
          </p>
          <p>
            The arithmetic lives in pure, unit-tested functions shared by every tool and by the
            planner, so the same inputs always produce the same number regardless of which page
            you are on. Each tool page shows its formula.
          </p>
        </section>

        <section>
          <h2>Why it&apos;s free</h2>
          <p>
            All {TOOLS.length} calculators and the planner are free, with no signup and no usage
            limits. The site is static, runs no inference of its own, and costs very little to
            operate — there is no reason to put a login in front of a calculator.
          </p>
        </section>

        <section>
          <h2>What it is not</h2>
          <p>
            These are estimates, not quotes. Real bills depend on traffic patterns, retries, cache
            behaviour, and pricing tiers that no calculator can see. Use these numbers to size a
            decision and to find where your spend concentrates — then confirm against your
            provider&apos;s own billing before committing to anything.
          </p>
        </section>
      </div>

      <div className="mt-10 max-w-2xl">
        <InfoBox tone="info">
          Found an error, a stale price, or a calculator that gives a wrong answer? Please{" "}
          <Link href="/contact" className="underline">
            get in touch
          </Link>{" "}
          — corrections are the most useful contribution anyone can make here.
        </InfoBox>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <LinkButton href="/tools">Browse the tools</LinkButton>
        <LinkButton href="/pricing" variant="secondary">
          Pricing database
        </LinkButton>
      </div>
    </Container>
  );
}

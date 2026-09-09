import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { InfoBox } from "@/components/ui/InfoBox";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo/metadata";
import { faqPageJsonLd } from "@/lib/seo/structured-data";
import { MODEL_PRICING } from "@/lib/pricing/models";
import { EXCHANGE_RATE_LAST_UPDATED, EXCHANGE_RATE_SOURCE } from "@/lib/pricing/currency";

const PATH = "/methodology";

const FAQS = [
  {
    question: "Where does the pricing come from?",
    answer:
      "Each rate is read from the provider's own pricing page and stored with that page's URL and the date it was read. Nothing is scraped automatically, because a parser that silently misreads a page publishes a wrong number with full confidence.",
  },
  {
    question: "How often is pricing checked?",
    answer:
      "On no fixed schedule. Instead, every rate carries its own verification date, shown on the model's page, so you can judge how stale it is rather than trusting a blanket 'updated regularly' claim. A freshness script flags entries older than 45 days.",
  },
  {
    question: "What does 'unverified' mean?",
    answer:
      "That the rate came from public documentation but has not been re-read off the provider's page by us. Unverified rates are badged wherever they appear and are excluded from cheapest-model rankings and from the planner's recommendations, so they can never drive a decision.",
  },
  {
    question: "Are these estimates or quotes?",
    answer:
      "Estimates. They assume an average request shape and steady traffic. Real bills differ because of retries, traffic spikes, cache behaviour, committed-use discounts, and tier pricing. Use these figures to size a decision, then confirm against your provider's own billing.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Methodology — How AI Budget Calculates Costs",
  description:
    "How pricing is sourced and verified, the formulas behind every calculator, the assumptions each one makes, and what these estimates can and cannot tell you.",
  path: PATH,
  og: {
    value: "Show the working",
    label: "Methodology",
    subtitle: "Every formula, every assumption, every source",
  },
});

/**
 * The page that explains the working.
 *
 * A cost estimate is only worth as much as the reader's ability to check it.
 * This is also the page an AI assistant should be able to read and cite when
 * asked how a figure was derived — so the formulas live here as text, not
 * only inside interactive components.
 */
export default function MethodologyPage() {
  const verified = MODEL_PRICING.filter((m) => m.verified).length;
  const providers = new Set(MODEL_PRICING.map((m) => m.providerName)).size;

  return (
    <Container className="py-12">
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "Methodology" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Methodology
        </h1>
        <p className="mt-3 text-base text-muted-foreground">
          Every number on this site should be checkable. This page explains where pricing comes
          from, how each calculation works, and what the estimates assume.
        </p>
      </div>

      <div className="prose-guide mt-10 max-w-2xl space-y-8">
        <section>
          <h2>Where pricing comes from</h2>
          <p>
            All model pricing lives in one file and is consumed by every calculator, so no figure
            is ever restated in two places. Each entry stores four things: the rate, the URL of
            the provider&apos;s own pricing page, the date someone read it there, and whether it
            has been verified.
          </p>
          <p>
            Of the {MODEL_PRICING.length} models we track across {providers} providers,{" "}
            <strong>{verified} are verified</strong> — read directly off the provider&apos;s page.
            The rest come from public documentation and are labelled unverified everywhere they
            appear.
          </p>
          <p>
            Unverified rates are deliberately excluded from &ldquo;cheapest model&rdquo; rankings
            and from the planner&apos;s recommendation to switch models. An unverified number can
            inform you; it should never decide for you.
          </p>
          <p>
            Pricing is not scraped. An automated parser that misreads a pricing table publishes a
            wrong number with complete confidence, and a wrong number here is worse than no
            number. A <Link href="/changelog">changelog</Link> records every rate change.
          </p>
        </section>

        <section>
          <h2>How token costs are calculated</h2>
          <p>
            Providers bill per million tokens, with separate rates for input and output. Output
            typically costs three to five times more, because generation is sequential while
            reading a prompt can be parallelised.
          </p>
          <FormulaBlock>
{`input cost  = (input tokens × requests / 1,000,000) × input price
output cost = (output tokens × requests / 1,000,000) × output price
total cost  = input cost + output cost`}
          </FormulaBlock>
          <p>
            Three modifiers commonly apply. Prompt caching bills a repeated prefix at a reduced
            rate — roughly 10% of list on Anthropic, 50% on OpenAI. Batch APIs offer around 50%
            off in exchange for asynchronous processing. Reasoning models bill hidden thinking
            tokens as output, so their real cost runs well above what the visible answer suggests.
          </p>
        </section>

        <section>
          <h2>How token counts are estimated</h2>
          <p>
            Where you paste text, tokens are counted with the real byte-pair encoding tokenizer
            (<code>o200k_base</code> or <code>cl100k_base</code>), running in your browser. That
            is an exact count for the OpenAI families.
          </p>
          <p>
            Anthropic, Google, and Meta do not publish browser-usable tokenizers, so those counts
            are calibrated estimates and are labelled as such. We do not use a
            characters-÷-4 approximation anywhere: it diverges 15-30% on ordinary prose and much
            further on code, JSON, and non-Latin scripts.
          </p>
        </section>

        <section>
          <h2>How RAG costs are estimated</h2>
          <p>
            A RAG bill has three parts that behave differently: a one-off indexing cost, a fixed
            monthly storage cost, and a per-query cost that scales with traffic.
          </p>
          <FormulaBlock>
{`chunks        = corpus tokens / (chunk size − overlap)
indexing      = chunks × chunk size × embedding price / 1,000,000
storage       = vector DB base + per-million-vector rate
prompt tokens = retrieved chunks × chunk size + instructions
query cost    = queries × (prompt tokens × input price
                           + answer tokens × output price) / 1,000,000`}
          </FormulaBlock>
          <p>
            At any real traffic level the query term dominates, which is why the number of chunks
            retrieved per question matters far more than the size of the corpus. See the{" "}
            <Link href="/tools/rag-cost-calculator">RAG Cost Calculator</Link>.
          </p>
        </section>

        <section>
          <h2>How infrastructure costs are estimated</h2>
          <p>
            Vector database, GPU, audio, and image figures are <strong>planning estimates</strong>,
            not verified rates. Those vendors price on pods, replicas, regions, read units, and
            committed-use discounts that a single number cannot capture honestly. They are
            normalised to one comparable monthly shape so vendors can be ranked, and every page
            using them says so.
          </p>
          <p>
            GPU hourly rates are representative on-demand prices. Spot and preemptible capacity is
            often 50-70% cheaper; reserved capacity cheaper still.
          </p>
        </section>

        <section>
          <h2>How currency conversion works</h2>
          <p>
            Providers denominate everything in USD, so USD is the base unit throughout the
            calculation engine. Other currencies are a display conversion applied at the last
            moment, at a single market mid-rate ({EXCHANGE_RATE_SOURCE}, last updated{" "}
            {EXCHANGE_RATE_LAST_UPDATED}).
          </p>
          <p>
            Your actual invoice will use your provider&apos;s own conversion on the day, which
            will differ.
          </p>
        </section>

        <section>
          <h2>What these estimates assume</h2>
          <ul>
            <li>An average request shape. Real traffic is spikier, and long requests cost disproportionately more.</li>
            <li>No retries, failed generations, or requests discarded by the user.</li>
            <li>No committed-use, volume, or negotiated discounts.</li>
            <li>Steady monthly traffic rather than launch spikes.</li>
            <li>List pricing on the first-party API, not a reseller or cloud marketplace.</li>
          </ul>
        </section>

        <section>
          <h2>What this site does not do</h2>
          <ul>
            <li>It does not invent pricing. If a rate cannot be confirmed, the previous value stays and is flagged.</li>
            <li>It does not claim figures are current unless they carry a verification date.</li>
            <li>It does not collect your inputs. Every calculation runs in your browser.</li>
            <li>It does not give financial advice. These are engineering estimates.</li>
          </ul>
        </section>
      </div>

      <div className="mt-10 max-w-2xl">
        <InfoBox tone="warning">
          Found a number that looks wrong? That is the most useful thing you can report. Every
          model page links to the provider&apos;s official pricing page — check it, then{" "}
          <Link href="/contact" className="underline">
            tell us
          </Link>
          .
        </InfoBox>
      </div>
    </Container>
  );
}

import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "About",
  description: "What AIKit is, who it's for, and how it approaches accuracy.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <Container className="max-w-2xl py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/about", label: "About" }]} />
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        About AIKit
      </h1>

      <div className="prose-guide mt-8 space-y-5 text-sm leading-relaxed text-foreground">
        <p>
          AIKit is a free AI engineering toolkit: fast, focused calculators for the estimates
          engineers reach for constantly when building LLM and RAG applications — token counts,
          API costs, context window usage, chunking, and classic ML metrics.
        </p>

        <h2>Who it&apos;s for</h2>
        <p>
          AI/ML engineers, application developers, data scientists, students, and founders who
          need a quick, trustworthy number without spinning up a notebook or signing up for
          another account.
        </p>

        <h2>Our approach to accuracy</h2>
        <p>
          Every formula on this site is documented on its tool page so you can verify it
          independently. Where a number depends on external, frequently-changing data — like
          provider pricing — we clearly label it as example/demo data rather than presenting it
          as current fact. We&apos;d rather show &quot;undefined&quot; than a misleading number.
        </p>

        <h2>Privacy</h2>
        <p>
          Every calculator runs entirely in your browser. Text and numbers you enter are never
          sent to a server.
        </p>
      </div>
    </Container>
  );
}

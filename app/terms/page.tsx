import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Terms",
  description: "Terms of use for AI Budget's free calculators and educational content.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <Container className="max-w-2xl py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/terms", label: "Terms" }]} />
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Terms</h1>

      <div className="prose-guide mt-8 space-y-5 text-sm leading-relaxed text-foreground">
        <h2>Estimates, not guarantees</h2>
        <p>
          Calculations on AI Budget are estimates for planning purposes only. They are not
          guarantees of actual cost, performance, or model behavior. Always verify pricing and
          technical limits against the relevant provider&apos;s official documentation before
          making decisions based on these numbers.
        </p>

        <h2>No warranty</h2>
        <p>
          AI Budget is provided &quot;as is,&quot; without warranty of any kind, express or implied.
        </p>

        <h2>Use of the site</h2>
        <p>
          AI Budget is free to use. You may use the calculators and guides for personal or
          commercial project planning.
        </p>
      </div>
    </Container>
  );
}

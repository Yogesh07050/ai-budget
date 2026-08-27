import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Contact",
  description: "Get in touch about AI Budget — bugs, pricing corrections, or feature requests.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <Container className="max-w-2xl py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/contact", label: "Contact" }]} />
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Contact
      </h1>
      <p className="mt-3 text-base text-muted-foreground">
        Found a bug, an outdated pricing figure, or have a feature request? We&apos;d like to
        hear about it.
      </p>

      <div className="mt-8 rounded-lg border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">
          Email us at{" "}
          <a href="mailto:hello@aibudget.in" className="font-medium text-foreground underline underline-offset-2">
            hello@aibudget.in
          </a>
          . Since AI Budget has no backend or database in this version, contact is handled directly
          over email rather than a hosted form.
        </p>
      </div>
    </Container>
  );
}

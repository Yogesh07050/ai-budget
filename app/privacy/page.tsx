import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "Privacy",
  description: "How AI Budget handles data: what runs in your browser and what, if anything, is collected.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <Container className="max-w-2xl py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/privacy", label: "Privacy" }]} />
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Privacy
      </h1>

      <div className="prose-guide mt-8 space-y-5 text-sm leading-relaxed text-foreground">
        <h2>Calculator input</h2>
        <p>
          All calculators on AI Budget run entirely in your browser using JavaScript. Text and
          numbers you type into a calculator are never transmitted to a server or stored by us.
        </p>

        <h2>Analytics</h2>
        <p>
          AI Budget may collect anonymous, aggregate usage events (such as which tool page was
          viewed) when explicitly enabled by the site operator. These events never include
          anything you typed into a calculator — no pasted text, document contents, or personal
          information.
        </p>

        <h2>Cookies</h2>
        <p>AI Budget does not use cookies for tracking or advertising in this version.</p>
      </div>
    </Container>
  );
}

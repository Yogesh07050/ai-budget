import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { LinkButton } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        404
      </p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 max-w-md text-base text-muted-foreground">
        The link may be out of date, or the page may have moved. Try the planner or browse the
        full list of tools.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton href="/planner">Start Planning</LinkButton>
        <LinkButton href="/tools" variant="secondary">
          Browse Tools
        </LinkButton>
      </div>
    </Container>
  );
}

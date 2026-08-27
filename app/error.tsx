"use client";

import { useEffect } from "react";
import { Container } from "@/components/layout/Container";
import { Button, LinkButton } from "@/components/ui/Button";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Wire up a real error-tracking service here (e.g. Sentry) if one is
    // added later. For now, surface it in the browser console only.
    console.error(error);
  }, [error]);

  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        Error
      </p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-base text-muted-foreground">
        An unexpected error occurred while rendering this page. Your calculator inputs, if any,
        were never sent anywhere — it&apos;s safe to try again.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
        <LinkButton href="/" variant="secondary">
          Go home
        </LinkButton>
      </div>
    </Container>
  );
}

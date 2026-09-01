import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { buildMetadata } from "@/lib/seo/metadata";
import { GLOSSARY, GLOSSARY_CATEGORIES } from "@/content/glossary";

const PATH = "/glossary";

export const metadata: Metadata = buildMetadata({
  title: "AI Cost & Engineering Glossary",
  description:
    "Plain-English definitions of the terms an AI budget depends on — tokens, context windows, prompt caching, KV cache, embeddings, TTFT, and more.",
  path: PATH,
});

export default function GlossaryPage() {
  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "#", label: "Glossary" }]} />

      <div className="mt-4 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Glossary</h1>
        <p className="mt-3 text-base text-muted-foreground">
          {GLOSSARY.length} terms you need to reason about what an AI application costs — each one
          linked to the tool that puts it to work.
        </p>
      </div>

      <nav className="mt-8 flex flex-wrap gap-2" aria-label="Glossary categories">
        {GLOSSARY_CATEGORIES.map((cat) => (
          <a
            key={cat.id}
            href={`#${cat.id}`}
            className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
          >
            {cat.label}
          </a>
        ))}
      </nav>

      <div className="mt-10 space-y-12">
        {GLOSSARY_CATEGORIES.map((cat) => {
          const terms = GLOSSARY.filter((t) => t.category === cat.id);
          if (terms.length === 0) return null;

          return (
            <section key={cat.id} id={cat.id} className="scroll-mt-20">
              <h2 className="text-xl font-semibold text-foreground">{cat.label}</h2>
              <dl className="mt-4 space-y-6">
                {terms.map((term) => (
                  <div key={term.slug} id={term.slug} className="scroll-mt-20">
                    <dt className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold text-foreground">{term.term}</span>
                      <Badge>{cat.label}</Badge>
                    </dt>
                    <dd className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
                      {term.definition}
                      {term.link && (
                        <>
                          {" "}
                          <Link
                            href={term.link.href}
                            className="font-medium text-foreground underline underline-offset-2 hover:text-accent"
                          >
                            {term.link.label} →
                          </Link>
                        </>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
    </Container>
  );
}

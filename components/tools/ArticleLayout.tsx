import type { ReactNode } from "react";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { RelatedLinks } from "@/components/tools/RelatedLinks";
import { JsonLd } from "@/components/seo/JsonLd";
import { articleJsonLd } from "@/lib/seo/structured-data";
import { getArticlesByCategory } from "@/content/learn";
import { getToolsByCategory } from "@/lib/tools";
import { CATEGORY_STYLES } from "@/lib/category-colors";
import type { ArticleMeta } from "@/lib/types";

interface ArticleLayoutProps {
  article: ArticleMeta;
  children: ReactNode;
}

export function ArticleLayout({ article, children }: ArticleLayoutProps) {
  const path = `/learn/${article.slug}`;
  const style = CATEGORY_STYLES[article.category];

  return (
    <Container className="py-12">
      <JsonLd data={articleJsonLd({ title: article.title, description: article.description, path })} />

      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/learn", label: "Learn" },
          { href: "#", label: article.title },
        ]}
      />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <article className="max-w-2xl">
          <Badge className={style.badge}>
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
            {style.label}
          </Badge>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {article.title}
          </h1>
          <p className="mt-3 text-base text-muted-foreground">{article.description}</p>

          <div className="prose-guide mt-8 space-y-5 text-sm leading-relaxed text-foreground">
            {children}
          </div>
        </article>

        <aside className="space-y-8">
          <RelatedLinks
            title="Related guides"
            links={getArticlesByCategory(article.category, article.slug, 3).map((a) => ({
              href: `/learn/${a.slug}`,
              label: a.title,
            }))}
          />
          <RelatedLinks
            title="Related tools"
            links={getToolsByCategory(article.category)
              .slice(0, 3)
              .map((t) => ({ href: `/tools/${t.slug}`, label: t.name }))}
          />
        </aside>
      </div>
    </Container>
  );
}

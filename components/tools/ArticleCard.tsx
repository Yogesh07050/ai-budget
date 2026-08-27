import Link from "next/link";
import type { ArticleMeta } from "@/lib/types";
import { CATEGORY_STYLES } from "@/lib/category-colors";

export function ArticleCard({ article }: { article: ArticleMeta }) {
  const style = CATEGORY_STYLES[article.category];

  return (
    <Link
      href={`/learn/${article.slug}`}
      className="group block rounded-lg border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-md hover:shadow-accent/5"
    >
      <div className="flex items-center gap-2">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />
        <h3 className="text-base font-semibold text-foreground group-hover:text-accent">
          {article.title}
        </h3>
      </div>
      <p className="mt-1.5 text-sm text-muted-foreground">{article.description}</p>
      <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-foreground">
        Read guide
        <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
          →
        </span>
      </span>
    </Link>
  );
}

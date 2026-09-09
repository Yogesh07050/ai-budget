import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structured-data";

interface Crumb {
  href: string;
  label: string;
}

/**
 * The visible breadcrumb trail, and the BreadcrumbList that describes it.
 *
 * Emitting the schema here rather than at each call site means every page
 * that shows a trail gets the markup automatically, and the two can never
 * drift apart — they are generated from one array.
 */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const schema = breadcrumbJsonLd(items);

  return (
    <>
      {schema && <JsonLd data={schema} />}
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          {items.map((item, index) => (
            <li key={item.href} className="flex items-center gap-1.5">
              {index > 0 && <span aria-hidden="true">/</span>}
              {index === items.length - 1 ? (
                <span aria-current="page" className="text-foreground">
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className="transition-colors hover:text-foreground">
                  {item.label}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

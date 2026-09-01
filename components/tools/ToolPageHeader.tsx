import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { CATEGORY_STYLES } from "@/lib/category-colors";
import type { ToolCategoryId } from "@/lib/types";

interface ToolPageHeaderProps {
  name: string;
  description: string;
  category: ToolCategoryId;
}

export function ToolPageHeader({ name, description, category }: ToolPageHeaderProps) {
  const style = CATEGORY_STYLES[category];

  return (
    <div>
      <Breadcrumbs
        items={[
          { href: "/", label: "Home" },
          { href: "/tools", label: "Tools" },
          { href: "#", label: name },
        ]}
      />
      <div className="mt-4">
        <Badge className={style.badge}>
          <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
          {style.label}
        </Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {name}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

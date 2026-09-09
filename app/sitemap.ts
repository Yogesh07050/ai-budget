import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/seo/config";
import { TOOLS } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";
import { MODEL_PRICING, modelSlug } from "@/lib/pricing/models";
import { MODEL_TASKS } from "@/content/tasks";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = [
    "/",
    "/planner",
    "/tools",
    "/pricing",
    "/templates",
    "/glossary",
    "/changelog",
    "/about",
    "/learn",
    "/search",
    "/widgets",
    "/contact",
    "/privacy",
    "/terms",
  ];

  const toolPaths = TOOLS.map((tool) => `/tools/${tool.slug}`);
  const articlePaths = ARTICLES.map((article) => `/learn/${article.slug}`);
  const modelPaths = MODEL_PRICING.map((model) => `/models/${modelSlug(model)}`);

  const providerPaths = [...new Set(MODEL_PRICING.map((m) => m.providerName))].map(
    (name) => `/providers/${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`
  );

  const taskPaths = MODEL_TASKS.map((t) => `/cheapest-model-for/${t.slug}`);

  // Only comparisons involving a verified model are listed. The rest still
  // resolve on request, but shipping hundreds of low-value URLs to crawlers
  // dilutes the pages that matter.
  const verified = MODEL_PRICING.filter((m) => m.verified);
  const comparePaths: string[] = [];
  for (const a of verified) {
    for (const b of verified) {
      if (modelSlug(a) === modelSlug(b)) continue;
      comparePaths.push(`/compare/${modelSlug(a)}-vs-${modelSlug(b)}`);
    }
  }

  const priorityFor = (path: string): number => {
    if (path === "/") return 1;
    if (path === "/pricing" || path === "/planner" || path === "/tools") return 0.9;
    if (path.startsWith("/tools/")) return 0.8;
    if (path.startsWith("/cheapest-model-for/")) return 0.8;
    if (path.startsWith("/providers/")) return 0.7;
    if (path.startsWith("/models/")) return 0.6;
    if (path.startsWith("/compare/")) return 0.5;
    return 0.7;
  };

  return [
    ...staticPaths,
    ...toolPaths,
    ...articlePaths,
    ...modelPaths,
    ...providerPaths,
    ...taskPaths,
    ...comparePaths,
  ].map((path) => ({
    url: `${siteConfig.url}${path}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: priorityFor(path),
  }));
}

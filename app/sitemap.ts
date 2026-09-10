import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/seo/config";
import { TOOLS } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPaths = ["/", "/planner", "/tools", "/learn", "/about", "/contact", "/privacy", "/terms"];

  const toolPaths = TOOLS.map((tool) => `/tools/${tool.slug}`);
  const articlePaths = ARTICLES.map((article) => `/learn/${article.slug}`);

  return [...staticPaths, ...toolPaths, ...articlePaths].map((path) => ({
    url: `${siteConfig.url}${path}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.7,
  }));
}

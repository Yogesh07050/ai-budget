import { siteConfig } from "@/lib/seo/config";
import { CHANGELOG } from "@/content/changelog";

/**
 * RSS feed for the changelog, including recorded model price changes.
 *
 * With no accounts and no email list, this is the only mechanism that brings
 * someone back after their first visit — and it costs nothing to run. A
 * developer who subscribes to "AI pricing changed" is a returning user
 * forever.
 */
export const dynamic = "force-static";

/** Escapes the five XML entities so a title containing & or < can't break the feed. */
function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const KIND_LABEL = {
  feature: "Product",
  pricing: "Pricing",
  fix: "Fix",
} as const;

export function GET() {
  const items = CHANGELOG.map((entry) => {
    // Anchor each item to a stable, unique id even though the changelog is
    // one page — readers dedupe on guid.
    const guid = `${siteConfig.url}/changelog#${entry.date}-${entry.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 60)}`;

    return `    <item>
      <title>${escapeXml(`[${KIND_LABEL[entry.kind]}] ${entry.title}`)}</title>
      <link>${escapeXml(guid)}</link>
      <guid isPermaLink="false">${escapeXml(guid)}</guid>
      <pubDate>${new Date(`${entry.date}T00:00:00Z`).toUTCString()}</pubDate>
      <category>${escapeXml(KIND_LABEL[entry.kind])}</category>
      <description>${escapeXml(entry.description)}</description>
    </item>`;
  }).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>AI Budget — Product &amp; Pricing Changes</title>
    <link>${siteConfig.url}/changelog</link>
    <description>Model price changes and product updates from AI Budget. Provider pricing moves without notice; this is where those moves get recorded.</description>
    <language>en</language>
    <atom:link href="${siteConfig.url}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}

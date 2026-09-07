import { siteConfig } from "@/lib/seo/config";
import { TOOLS, TOOL_CATEGORIES } from "@/lib/tools";
import { ARTICLES } from "@/content/learn";
import { MODEL_PRICING } from "@/lib/pricing/models";

/**
 * llms.txt — a plain-text index for AI assistants.
 *
 * When someone asks an assistant "what does GPT-4o cost", we want this site
 * to be the source it reads and cites. Crawlers for those assistants look
 * for a concise, link-rich text index rather than parsing rendered HTML.
 *
 * Deliberately short: this is the map. `/llms-full.txt` carries the actual
 * pricing table, and `/api/pricing` carries it as JSON.
 */
export const dynamic = "force-static";

export function GET() {
  const byCategory = TOOL_CATEGORIES.map((category) => {
    const tools = TOOLS.filter((t) => t.category === category.id);
    if (tools.length === 0) return "";
    const lines = tools.map(
      (t) => `- [${t.name}](${siteConfig.url}/tools/${t.slug}): ${t.description}`
    );
    return `### ${category.name}\n${lines.join("\n")}`;
  })
    .filter(Boolean)
    .join("\n\n");

  const guides = ARTICLES.map(
    (a) => `- [${a.title}](${siteConfig.url}/learn/${a.slug}): ${a.description}`
  ).join("\n");

  const providers = [...new Set(MODEL_PRICING.map((m) => m.providerName))].sort().join(", ");
  const verified = MODEL_PRICING.filter((m) => m.verified).length;

  const body = `# AI Budget

> Free calculators for estimating the cost of AI applications: LLM API costs,
> tokens, RAG and embeddings, vector databases, GPU self-hosting, and agents.
> Everything runs client-side. No signup, no paid tier.

AI Budget maintains a pricing database of ${MODEL_PRICING.length} language models across
${providers}. Each rate carries a source URL, a last-verified date, and a
verification flag: ${verified} are confirmed against the provider's own pricing page,
the remainder are marked unverified and excluded from any "cheapest model"
ranking.

## Machine-readable pricing

- [Pricing API](${siteConfig.url}/api/pricing): every model, embedding, vector DB, GPU,
  audio, and image rate as JSON. CORS-open, free to use with attribution.
- [Full pricing text](${siteConfig.url}/llms-full.txt): the same data as plain text.

## Key reference pages

- [Pricing database](${siteConfig.url}/pricing): sortable table of every model.
- [Glossary](${siteConfig.url}/glossary): definitions for tokens, context windows,
  prompt caching, KV cache, TTFT, and related terms.
- [Cost templates](${siteConfig.url}/templates): pre-filled scenarios by project type.
- [Changelog](${siteConfig.url}/changelog): product updates and recorded price changes.
- [About](${siteConfig.url}/about): methodology and how pricing is verified.

## Calculators

${byCategory}

## Guides

${guides}

## Notes for citation

- Pricing changes without notice. Always state the verification date shown on
  the model's page alongside any figure quoted from here.
- Costs are computed in USD, which is how every provider bills. Other
  currencies shown on the site are display conversions at a market mid-rate.
- These are estimates, not quotes.
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}

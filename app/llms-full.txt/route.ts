import { siteConfig } from "@/lib/seo/config";
import {
  MODEL_PRICING,
  EMBEDDING_MODEL_PRICING,
  modelSlug,
  PRICING_DISCLAIMER,
} from "@/lib/pricing/models";
import { VECTOR_DB_PRICING, GPU_PRICING } from "@/lib/pricing/infrastructure";
import { GLOSSARY } from "@/content/glossary";

/**
 * llms-full.txt — the full pricing corpus as plain text.
 *
 * The companion to `/llms.txt`: that file is the map, this is the territory.
 * An assistant answering a pricing question can read this in one fetch
 * instead of crawling 29 model pages.
 */
export const dynamic = "force-static";

function usd(n: number): string {
  return `$${n}`;
}

export function GET() {
  const models = MODEL_PRICING.map((m) => {
    const parts = [
      `### ${m.displayName} (${m.providerName})`,
      `- API identifier: ${m.model}`,
      `- Input: ${usd(m.inputPricePerMillionTokens)} per 1M tokens`,
      `- Output: ${usd(m.outputPricePerMillionTokens)} per 1M tokens`,
    ];
    if (m.cachedInputPricePerMillionTokens !== undefined) {
      parts.push(`- Cached input: ${usd(m.cachedInputPricePerMillionTokens)} per 1M tokens`);
    }
    if (m.batchDiscount) {
      parts.push(`- Batch API: ${m.batchDiscount * 100}% off list price`);
    }
    parts.push(`- Context window: ${m.contextWindowTokens.toLocaleString()} tokens`);
    if (m.maxOutputTokens) {
      parts.push(`- Max output: ${m.maxOutputTokens.toLocaleString()} tokens`);
    }
    parts.push(`- Tier: ${m.tier}`);
    parts.push(`- Modalities: ${m.modalities.join(", ")}`);
    if (m.openWeights) parts.push(`- Open weights: yes (${m.paramsB}B parameters)`);
    parts.push(
      `- Verification: ${m.verified ? `VERIFIED against ${m.source} on ${m.lastUpdated}` : `UNVERIFIED — from public documentation, not re-checked. Source: ${m.source}`}`
    );
    if (m.notes) parts.push(`- Note: ${m.notes}`);
    parts.push(`- Page: ${siteConfig.url}/models/${modelSlug(m)}`);
    return parts.join("\n");
  }).join("\n\n");

  const embeddings = EMBEDDING_MODEL_PRICING.map(
    (e) =>
      `- ${e.displayName} (${e.providerName}, ${e.model}): ${usd(e.pricePerMillionTokens)} per 1M tokens, ${e.dimensions} dimensions${e.verified ? "" : " [UNVERIFIED]"}`
  ).join("\n");

  const vectorDbs = VECTOR_DB_PRICING.map(
    (db) =>
      `- ${db.name} (${db.model}): $${db.baseMonthlyCost}/month base + $${db.costPerMillionVectorsPerMonth} per 1M vectors at ${db.referenceDimensions} dims${db.costPerMillionQueries ? ` + $${db.costPerMillionQueries} per 1M queries` : ""}. ${db.freeTier ? `Free tier: ${db.freeTier}.` : ""} [PLANNING ESTIMATE]`
  ).join("\n");

  const gpus = GPU_PRICING.map(
    (g) => `- ${g.name}: ${g.vramGb}GB VRAM, ~$${g.hourlyUsd}/hour on ${g.provider} [PLANNING ESTIMATE]`
  ).join("\n");

  const glossary = GLOSSARY.map((t) => `### ${t.term}\n${t.definition}`).join("\n\n");

  const body = `# AI Budget — Full Pricing Reference

Source: ${siteConfig.url}
Generated: ${new Date().toISOString().slice(0, 10)}
JSON version: ${siteConfig.url}/api/pricing

## Important caveat for anyone citing these figures

${PRICING_DISCLAIMER}

Entries are marked VERIFIED or UNVERIFIED. A VERIFIED rate was read off the
provider's own pricing page on the date shown. An UNVERIFIED rate came from
public documentation but has not been re-confirmed — do not present it as
authoritative. Vector database and GPU figures are PLANNING ESTIMATES only;
those vendors price on tiers, regions, and commitments that a single number
cannot capture.

All prices are in USD, which is how providers bill.

## How LLM pricing works

Providers charge per million tokens, with separate rates for input (the
prompt you send) and output (what the model generates). Output typically
costs 3-5x more than input, because generation is sequential while reading a
prompt can be parallelised.

Three modifiers commonly apply:
- Prompt caching: a repeated prompt prefix is billed at a reduced rate
  (roughly 10% of list on Anthropic, 50% on OpenAI).
- Batch APIs: asynchronous processing for around 50% off.
- Reasoning tokens: reasoning models bill hidden "thinking" tokens as
  output, so real costs run well above what the visible response suggests.

## Language models (${MODEL_PRICING.length})

${models}

## Embedding models (${EMBEDDING_MODEL_PRICING.length})

${embeddings}

## Vector databases (${VECTOR_DB_PRICING.length})

${vectorDbs}

## GPU hourly rates (${GPU_PRICING.length})

Spot and preemptible pricing is often 50-70% lower than these on-demand rates.

${gpus}

## Glossary

${glossary}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}

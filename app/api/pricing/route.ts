import { MODEL_PRICING, EMBEDDING_MODEL_PRICING, PRICING_DISCLAIMER } from "@/lib/pricing/models";
import {
  VECTOR_DB_PRICING,
  GPU_PRICING,
  AUDIO_PRICING,
  IMAGE_PRICING,
  RERANK_PRICING,
} from "@/lib/pricing/infrastructure";
import { siteConfig } from "@/lib/seo/config";

/**
 * Public, free, CORS-open pricing API.
 *
 * Other people's tools can depend on this, which is the point — being the
 * source other calculators read from is worth more than the pageviews those
 * calculators would have sent us.
 *
 * Statically generated at build time: no runtime cost, and it can be served
 * straight from the CDN.
 */
export const dynamic = "force-static";

export function GET() {
  const body = {
    $schema: `${siteConfig.url}/api/pricing`,
    generatedAt: new Date().toISOString(),
    disclaimer: PRICING_DISCLAIMER,
    license: "Free to use with attribution to aibudget.in",
    counts: {
      models: MODEL_PRICING.length,
      embeddingModels: EMBEDDING_MODEL_PRICING.length,
      vectorDatabases: VECTOR_DB_PRICING.length,
      gpus: GPU_PRICING.length,
    },
    models: MODEL_PRICING,
    embeddingModels: EMBEDDING_MODEL_PRICING,
    rerankModels: RERANK_PRICING,
    audioModels: AUDIO_PRICING,
    imageModels: IMAGE_PRICING,
    vectorDatabases: VECTOR_DB_PRICING,
    gpus: GPU_PRICING,
  };

  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      // Deliberately open: this endpoint exists to be consumed by other
      // people's tools and pages.
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}

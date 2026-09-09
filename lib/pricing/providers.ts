import type { Provider } from "@/lib/types";
import { MODEL_PRICING } from "./models";

export const PROVIDERS: Provider[] = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google" },
];

/**
 * URL-safe slug for a provider, e.g. "Amazon Bedrock" → "amazon-bedrock".
 *
 * This lived inline in three files — the provider page, the sitemap, and the
 * search index — which is exactly how a route and its sitemap entry drift
 * apart. One definition, imported everywhere.
 */
export function providerSlug(providerName: string): string {
  return providerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Every provider that actually has models in the pricing database. */
export function providerNames(): string[] {
  return [...new Set(MODEL_PRICING.map((m) => m.providerName))];
}

export function findProviderBySlug(slug: string): string | null {
  return providerNames().find((name) => providerSlug(name) === slug) ?? null;
}

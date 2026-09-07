import type { Metadata } from "next";
import { siteConfig } from "./config";

interface BuildMetadataInput {
  title: string;
  description: string;
  path: string;
  /** Overrides for the generated Open Graph card. */
  og?: OgImageInput;
}

export interface OgImageInput {
  /** Headline text. Defaults to the page title. */
  title?: string;
  /** Supporting line under the headline. Defaults to the description. */
  subtitle?: string;
  /** A large number to lead with, e.g. "$4,200/mo". */
  value?: string;
  /** Caption above the value, e.g. "Estimated monthly cost". */
  label?: string;
  /** Small pill beside the logo, e.g. "Calculator". */
  badge?: string;
}

/**
 * URL for a generated Open Graph card.
 *
 * Shared calculator links are this product's main growth loop, and a link
 * whose preview shows the actual number gets clicked far more than one
 * showing a generic site card.
 */
export function ogImageUrl(input: OgImageInput): string {
  const params = new URLSearchParams();
  if (input.title) params.set("title", input.title);
  if (input.subtitle) params.set("subtitle", input.subtitle);
  if (input.value) params.set("value", input.value);
  if (input.label) params.set("label", input.label);
  if (input.badge) params.set("badge", input.badge);
  return `${siteConfig.url}/og?${params.toString()}`;
}

export function buildMetadata({ title, description, path, og }: BuildMetadataInput): Metadata {
  const url = `${siteConfig.url}${path}`;
  const fullTitle = `${title} | ${siteConfig.name}`;

  const image = ogImageUrl({
    title: og?.title ?? title,
    // Descriptions run long; the card truncates, but trimming here keeps the
    // URL short enough to stay well inside crawler URL limits.
    subtitle: og?.subtitle ?? description.slice(0, 120),
    value: og?.value,
    label: og?.label,
    badge: og?.badge,
  });

  return {
    title: fullTitle,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: siteConfig.name,
      type: "website",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
  };
}

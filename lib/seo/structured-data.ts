import { siteConfig } from "./config";
import type { FAQItem } from "@/lib/types";

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    publisher: { "@id": `${siteConfig.url}/#organization` },
  };
}

/**
 * The publisher identity, emitted once site-wide.
 *
 * Organization previously existed only nested inside Article publisher
 * fields, which gives search engines no stable entity to attach the site's
 * reputation to. The `@id` lets other schema on the site reference this one
 * rather than restating it.
 *
 * Deliberately minimal: no founder, no address, no social profiles, no
 * ratings. Asserting facts we cannot back is worse than omitting them.
 */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    logo: {
      "@type": "ImageObject",
      url: `${siteConfig.url}/icon.svg`,
    },
  };
}

/**
 * BreadcrumbList for the trail already rendered on the page.
 *
 * The visual breadcrumbs existed without any machine-readable counterpart,
 * so search results showed a bare URL where a hierarchy could have been.
 * The final crumb is the current page and carries no `item`, per the spec —
 * pointing it at "#" (as the UI does) would be an invalid URL in the graph.
 */
export function breadcrumbJsonLd(items: { href: string; label: string }[]) {
  if (items.length < 2) return null;

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => {
      const isLast = index === items.length - 1;
      return {
        "@type": "ListItem",
        position: index + 1,
        name: item.label,
        ...(isLast || item.href === "#"
          ? {}
          : { item: `${siteConfig.url}${item.href}` }),
      };
    }),
  };
}

export function softwareApplicationJsonLd(input: {
  name: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: input.name,
    description: input.description,
    url: `${siteConfig.url}${input.path}`,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any (web browser)",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };
}

export function faqPageJsonLd(faqs: FAQItem[]) {
  if (faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function articleJsonLd(input: {
  title: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description,
    url: `${siteConfig.url}${input.path}`,
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
    },
  };
}

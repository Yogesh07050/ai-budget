import Script from "next/script";

/**
 * Loads the configured analytics provider, or nothing at all.
 *
 * Renders null unless NEXT_PUBLIC_ANALYTICS_PROVIDER is set, so a default
 * deployment ships zero third-party script tags. Both supported providers
 * are cookieless and collect no personal data.
 *
 * Remember to add the script host to the CSP in next.config.ts —
 * ANALYTICS_HOST there reads the same env var.
 */
export function AnalyticsScript() {
  const provider = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER;
  const domain = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN;
  const scriptUrl = process.env.NEXT_PUBLIC_ANALYTICS_SCRIPT_URL;
  const websiteId = process.env.NEXT_PUBLIC_ANALYTICS_WEBSITE_ID;

  if (provider === "plausible" && domain) {
    return (
      <Script
        defer
        data-domain={domain}
        // Self-hosted instances override the host; the default is Plausible Cloud.
        src={scriptUrl || "https://plausible.io/js/script.tagged-events.js"}
        strategy="afterInteractive"
      />
    );
  }

  if (provider === "umami" && websiteId && scriptUrl) {
    return (
      <Script defer data-website-id={websiteId} src={scriptUrl} strategy="afterInteractive" />
    );
  }

  return null;
}

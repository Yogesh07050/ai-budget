import type { NextConfig } from "next";

// No external scripts, fonts, images, or APIs are loaded at runtime — every
// calculation runs client-side and next/font self-hosts Geist at build time.
// 'unsafe-inline' is required for script-src/style-src because Next.js's own
// hydration payload and this app's theme-init script are inline, and a few
// components set inline `style` (progress bars) — there is no nonce-based
// middleware in front of this fully statically-generated app.
/**
 * Analytics is opt-in and self-configurable, so the CSP has to widen by
 * exactly the configured host — and by nothing when analytics is off. The
 * default deployment keeps the original locked-down policy.
 */
function analyticsHost(): string {
  const provider = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER;
  if (!provider) return "";

  const explicit = process.env.NEXT_PUBLIC_ANALYTICS_SCRIPT_URL;
  if (explicit) {
    try {
      return new URL(explicit).origin;
    } catch {
      return "";
    }
  }

  return provider === "plausible" ? "https://plausible.io" : "";
}

const ANALYTICS_HOST = analyticsHost();

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${ANALYTICS_HOST ? ` ${ANALYTICS_HOST}` : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  `connect-src 'self'${ANALYTICS_HOST ? ` ${ANALYTICS_HOST}` : ""}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  // The embeddable widget is framed by third parties on purpose; every other
  // route stays un-framable. The per-route override lives in headers() below.
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

/** Same policy, but embeddable — used only for /embed/*. */
const EMBED_CONTENT_SECURITY_POLICY = CONTENT_SECURITY_POLICY.replace(
  "frame-ancestors 'none'",
  "frame-ancestors *"
);

const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  // Omits the `X-Powered-By: Next.js` response header.
  poweredByHeader: false,

  async headers() {
    return [
      // Every matching rule contributes its headers, so the default rule has
      // to exclude /embed rather than being overridden by a later one — an
      // `X-Frame-Options: DENY` from here would block the widget in every
      // browser regardless of what the embed rule says.
      { source: "/((?!embed/).*)", headers: SECURITY_HEADERS },
      // The embed route is meant to be iframed by other people's sites, so it
      // keeps every security header except the two that forbid framing.
      {
        source: "/embed/:path*",
        headers: [
          ...SECURITY_HEADERS.filter(
            (h) => h.key !== "X-Frame-Options" && h.key !== "Content-Security-Policy"
          ),
          { key: "Content-Security-Policy", value: EMBED_CONTENT_SECURITY_POLICY },
        ],
      },
    ];
  },

  // Short, high-intent SEO URLs redirect to their canonical /tools page rather
  // than duplicating content on a second route.
  async redirects() {
    return [
      { source: "/llm-cost-calculator", destination: "/tools/llm-cost-calculator", permanent: true },
      { source: "/ai-cost-calculator", destination: "/tools/ai-project-cost-calculator", permanent: true },
      { source: "/rag-cost-calculator", destination: "/tools/ai-project-cost-calculator", permanent: true },
      { source: "/embedding-cost-calculator", destination: "/tools/embedding-cost-calculator", permanent: true },
      { source: "/token-calculator", destination: "/tools/tokenizer-playground", permanent: true },

      // Two tools were folded into better versions of themselves. Both had
      // real inbound links, so the old paths redirect rather than 404.
      //
      // The old Token Calculator estimated tokens at a flat 4 characters
      // each — the very approximation the Tokenizer Playground exists to
      // replace. Shipping both meant offering a wrong answer beside a right
      // one.
      //
      // Model Comparison did what /compare does, minus the tray, the export,
      // and the chart.
      {
        source: "/tools/token-calculator",
        destination: "/tools/tokenizer-playground",
        permanent: true,
      },
      { source: "/tools/model-comparison", destination: "/compare", permanent: true },
      { source: "/context-window-calculator", destination: "/tools/context-window-calculator", permanent: true },
    ];
  },
};

export default nextConfig;

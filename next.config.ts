import type { NextConfig } from "next";

// No external scripts, fonts, images, or APIs are loaded at runtime — every
// calculation runs client-side and next/font self-hosts Geist at build time.
// 'unsafe-inline' is required for script-src/style-src because Next.js's own
// hydration payload and this app's theme-init script are inline, and a few
// components set inline `style` (progress bars) — there is no nonce-based
// middleware in front of this fully statically-generated app.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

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
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },

  // Short, high-intent SEO URLs redirect to their canonical /tools page rather
  // than duplicating content on a second route.
  async redirects() {
    return [
      { source: "/llm-cost-calculator", destination: "/tools/llm-cost-calculator", permanent: true },
      { source: "/ai-cost-calculator", destination: "/tools/ai-project-cost-calculator", permanent: true },
      { source: "/rag-cost-calculator", destination: "/tools/ai-project-cost-calculator", permanent: true },
      { source: "/embedding-cost-calculator", destination: "/tools/embedding-cost-calculator", permanent: true },
      { source: "/token-calculator", destination: "/tools/token-calculator", permanent: true },
      { source: "/context-window-calculator", destination: "/tools/context-window-calculator", permanent: true },
    ];
  },
};

export default nextConfig;

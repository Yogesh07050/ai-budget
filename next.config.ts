import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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

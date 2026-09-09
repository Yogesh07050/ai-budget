import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LlmCostCalculator } from "@/components/tools/calculators/LlmCostCalculator";
import { TokenizerPlayground } from "@/components/tools/calculators/TokenizerPlayground";
import { WhatCanIBuild } from "@/components/tools/calculators/WhatCanIBuild";
import { LogoMark } from "@/components/layout/Logo";
import { buildMetadata } from "@/lib/seo/metadata";
import { getToolBySlug } from "@/lib/tools";

/**
 * Embeddable widgets.
 *
 * A blog or docs page can iframe one of these, which puts a working
 * calculator (and the brand) in front of readers who would never have found
 * the site. Frame headers are relaxed for this route only — see
 * next.config.ts.
 */
interface Props {
  params: Promise<{ tool: string }>;
}

/** Only tools that work in a small, chrome-free frame are embeddable. */
const EMBEDDABLE = {
  "llm-cost": { slug: "llm-cost-calculator", Component: LlmCostCalculator },
  tokens: { slug: "tokenizer-playground", Component: TokenizerPlayground },
  "what-can-i-build": { slug: "what-can-i-build", Component: WhatCanIBuild },
} as const;

type EmbedKey = keyof typeof EMBEDDABLE;

export function generateStaticParams() {
  return Object.keys(EMBEDDABLE).map((tool) => ({ tool }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tool } = await params;
  const entry = EMBEDDABLE[tool as EmbedKey];
  if (!entry) return {};

  const meta = getToolBySlug(entry.slug);
  return {
    ...buildMetadata({
      title: meta?.name ?? "AI Budget",
      description: meta?.description ?? "",
      path: `/embed/${tool}`,
    }),
    // An embed should never be indexed in its own right; the canonical tool
    // page is what belongs in search results.
    robots: { index: false, follow: false },
  };
}

export default async function EmbedPage({ params }: Props) {
  const { tool } = await params;
  const entry = EMBEDDABLE[tool as EmbedKey];
  if (!entry) notFound();

  const meta = getToolBySlug(entry.slug);
  const { Component } = entry;

  return (
    <div className="p-4">
      <Component />

      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>{meta?.name}</span>
        <a
          href={`https://www.aibudget.in/tools/${entry.slug}?utm_source=embed`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-accent"
        >
          <LogoMark size={14} className="text-accent-foreground" />
          Powered by AI Budget
        </a>
      </div>
    </div>
  );
}


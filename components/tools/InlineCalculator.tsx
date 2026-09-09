"use client";

import Link from "next/link";
import { LlmCostCalculator } from "@/components/tools/calculators/LlmCostCalculator";
import { TokenizerPlayground } from "@/components/tools/calculators/TokenizerPlayground";
import { RagChunkCalculator } from "@/components/tools/calculators/RagChunkCalculator";
import { EmbeddingCostCalculator } from "@/components/tools/calculators/EmbeddingCostCalculator";
import { ContextWindowCalculator } from "@/components/tools/calculators/ContextWindowCalculator";
import { ConfusionMatrixCalculator } from "@/components/tools/calculators/ConfusionMatrixCalculator";
import { getToolBySlug } from "@/lib/tools";

/**
 * Drops a working calculator into the middle of a guide.
 *
 * The guides explain how a cost is derived and then leave the reader to go
 * and find the tool. Putting the tool in the paragraph that describes it
 * means they can try the idea the moment they read it — and it converts a
 * page of prose into something people stay on.
 */
const CALCULATORS = {
  "llm-cost-calculator": LlmCostCalculator,
  "tokenizer-playground": TokenizerPlayground,
  "rag-chunk-calculator": RagChunkCalculator,
  "embedding-cost-calculator": EmbeddingCostCalculator,
  "context-window-calculator": ContextWindowCalculator,
  "confusion-matrix-calculator": ConfusionMatrixCalculator,
} as const;

export type InlineCalculatorSlug = keyof typeof CALCULATORS;

export function InlineCalculator({
  slug,
  intro,
}: {
  slug: InlineCalculatorSlug;
  /** One line framing why the calculator appears here. */
  intro?: string;
}) {
  const Component = CALCULATORS[slug];
  const meta = getToolBySlug(slug);
  if (!Component) return null;

  return (
    <section className="my-8 not-prose" aria-label={`${meta?.name ?? "Calculator"} (inline)`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">
          Try it: {meta?.name ?? "Calculator"}
        </h3>
        <Link
          href={`/tools/${slug}`}
          className="text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          Open the full tool →
        </Link>
      </div>
      {intro && <p className="mb-3 text-sm text-muted-foreground">{intro}</p>}
      <Component />
    </section>
  );
}

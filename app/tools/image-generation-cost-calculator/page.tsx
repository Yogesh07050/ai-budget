import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { ImageGenCostCalculator } from "@/components/tools/calculators/ImageGenCostCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("image-generation-cost-calculator")!;
const PATH = "/tools/image-generation-cost-calculator";

const FAQS = [
  {
    question: "Why does the retry rate matter so much?",
    answer:
      "Because every generation bills, including the ones your users throw away. If people regenerate twice on average before keeping an image, your real cost is three times the naive estimate. This is the single most common reason image budgets overrun.",
  },
  {
    question: "How do I reduce retries?",
    answer:
      "Better prompting beats a better model. Prompt presets, style templates, negative prompts, and showing users a cheap low-resolution preview before committing to a full generation all cut the retry rate substantially.",
  },
  {
    question: "Is self-hosting Stable Diffusion cheaper?",
    answer:
      "At high volume, often yes — an image takes a few seconds on a mid-range GPU, so a single card can produce tens of thousands of images a month. Below a few thousand images, API pricing wins comfortably.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Image Generation Cost Calculator",
  description:
    "Budget for DALL·E 3, Imagen, FLUX, and Stable Diffusion — including the discarded attempts most estimates leave out.",
  path: PATH,
});

export default function ImageGenPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <ImageGenCostCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Image generation is priced per image, which makes it look simple — until you account
              for the images nobody keeps.
            </p>
            <FormulaBlock>
{`images_generated = images_kept × (1 + retries_per_kept_image)
monthly_cost     = images_generated × price_per_image
cost_per_kept    = monthly_cost / images_kept`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              The figure worth tracking is cost per <em>kept</em> image, not cost per generation.
              It is the only number that reflects what your feature actually costs to deliver, and
              it is the one that improves when you invest in prompting rather than switching
              providers.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

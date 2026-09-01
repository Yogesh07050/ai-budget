import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { ImageTokenCalculator } from "@/components/tools/calculators/ImageTokenCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("image-token-calculator")!;
const PATH = "/tools/image-token-calculator";

const FAQS = [
  {
    question: "How many tokens is an image?",
    answer:
      "It depends on the provider and the image's dimensions. A 1920×1080 screenshot is roughly 1,100 tokens on GPT-4o, about 1,600 on Claude, and around 774 on Gemini. There is no single answer, which is why estimates go wrong.",
  },
  {
    question: "Should I resize images before sending them?",
    answer:
      "Almost always. Providers downscale internally anyway, so sending a 4032×3024 phone photo wastes bandwidth without adding detail the model can use. Resizing so the shortest side is 768px captures nearly all the usable information for OpenAI models.",
  },
  {
    question: "What is OpenAI's 'low detail' mode?",
    answer:
      "A flat 85 tokens regardless of image size — the image is reduced to a single thumbnail. Excellent when the image is contextual, useless when it contains small text or fine detail you need read accurately.",
  },
  {
    question: "How do PDF pages count?",
    answer:
      "Most providers rasterise each page into an image, so a 20-page PDF costs roughly 20 images plus any extracted text. Long documents get expensive fast — worth checking before building a document-heavy feature.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Image Token Calculator for GPT-4o, Claude & Gemini",
  description:
    "Convert image dimensions to input tokens for every major vision model, and see what your image volume costs per month.",
  path: PATH,
});

export default function ImageTokenPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <ImageTokenCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How each provider counts</h2>
            <p className="text-sm text-muted-foreground">
              Images are billed as input tokens, but every provider derives the count differently.
              These are the published formulas:
            </p>
            <FormulaBlock>
{`OpenAI (high detail)
  1. scale to fit within 2048×2048
  2. scale so the shortest side is 768px
  3. tokens = 85 + 170 × ceil(w/512) × ceil(h/512)

Anthropic
  tokens = (width × height) / 750,  capped near 1600

Google Gemini
  ≤384×384        → 258 tokens
  larger          → 258 × ceil(w/768) × ceil(h/768)`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              The practical consequence: image-heavy features overrun their budgets more reliably
              than any other kind. A single HD screenshot can cost more input tokens than a full
              page of prose, and a document pipeline processing scanned pages multiplies that by
              every page.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

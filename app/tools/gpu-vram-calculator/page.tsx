import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { GpuVramCalculator } from "@/components/tools/calculators/GpuVramCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("gpu-vram-calculator")!;
const PATH = "/tools/gpu-vram-calculator";

const FAQS = [
  {
    question: "Can I run Llama 70B on a single RTX 4090?",
    answer:
      "Not at FP16 — the weights alone are around 130GB against the 4090's 24GB. At INT4 the weights drop to roughly 35GB, which still needs two cards. Set the sliders above to see the exact figure for your context length and concurrency.",
  },
  {
    question: "Why does my VRAM usage grow during a long conversation?",
    answer:
      "The KV cache stores the attention keys and values for every token in context, and it grows linearly with conversation length. Model weights are fixed; the KV cache is not — which is why a model that loads fine can run out of memory mid-session.",
  },
  {
    question: "How much quality do I lose with quantization?",
    answer:
      "INT8 is near-lossless for most tasks. INT4 is measurably worse — often fine for chat, frequently not fine for code generation or structured extraction. Always benchmark on your own evaluation set rather than trusting a general claim.",
  },
  {
    question: "Does this account for batching?",
    answer:
      "It models a flat allocation per concurrent sequence. Real inference servers such as vLLM and TGI use paged attention and continuous batching, which share memory far more efficiently — so treat this as a conservative upper bound above about 32 concurrent requests.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "GPU VRAM Calculator for LLMs",
  description:
    "Work out whether an open-weights LLM fits on your GPU. Calculates model weights, KV cache, and overhead for any parameter count, quantization, and context length.",
  path: PATH,
});

export default function GpuVramCalculatorPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <GpuVramCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Three things occupy GPU memory: the model weights, the KV cache, and runtime
              overhead. Weights are fixed once you pick a quantization. The KV cache scales with
              context length <em>and</em> concurrency, which is what turns a comfortable fit into
              an out-of-memory error under real traffic.
            </p>
            <FormulaBlock>
{`weights   = parameters × bytes_per_parameter
kv_cache  = 2 × layers × hidden_size × gqa_ratio × bytes
            × context_tokens × concurrent_requests
overhead  = (weights + kv_cache) × 0.15
total     = weights + kv_cache + overhead`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              Bytes per parameter is 2 at FP16, 1 at INT8, and 0.5 at INT4. The GQA ratio reflects
              grouped-query attention — most modern models share key/value heads across query
              heads, typically at 1/8, which shrinks the KV cache dramatically versus older
              multi-head designs.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

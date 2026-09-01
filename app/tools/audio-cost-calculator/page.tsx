import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { ToolPageHeader } from "@/components/tools/ToolPageHeader";
import { AudioCostCalculator } from "@/components/tools/calculators/AudioCostCalculator";
import { FormulaBlock } from "@/components/ui/FormulaBlock";
import { FAQSection } from "@/components/tools/FAQSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { ToolPageAside } from "@/components/tools/ToolPageAside";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/structured-data";
import { getToolBySlug } from "@/lib/tools";

const tool = getToolBySlug("audio-cost-calculator")!;
const PATH = "/tools/audio-cost-calculator";

const FAQS = [
  {
    question: "What does a voice application actually cost per call?",
    answer:
      "Three things stack: transcription of the caller's speech, the LLM turn that decides what to say, and speech synthesis of the reply. This page covers the first and third — use the LLM Cost Calculator for the middle, then add them together.",
  },
  {
    question: "When is self-hosting Whisper worth it?",
    answer:
      "Typically above roughly 10,000 minutes per month. Below that, per-minute API pricing is cheaper than an always-on GPU. The Self-Hosting vs API calculator will give you the crossover for your volume.",
  },
  {
    question: "Why is text-to-speech priced per character?",
    answer:
      "Because synthesis cost tracks the length of the text, not the audio duration, which depends on speaking rate. Roughly five characters per word is a reasonable planning conversion.",
  },
  {
    question: "Do premium voices cost more?",
    answer:
      "Considerably. Commodity TTS runs around $15 per million characters; highly natural cloned voices can be five to ten times that. If voice quality isn't core to your product, the cheaper tier usually suffices.",
  },
];

export const metadata: Metadata = buildMetadata({
  title: "Speech & Audio AI Cost Calculator",
  description:
    "Estimate transcription and text-to-speech costs across Whisper, Deepgram, AssemblyAI, OpenAI TTS, and ElevenLabs.",
  path: PATH,
});

export default function AudioCostPage() {
  return (
    <Container className="py-12">
      <JsonLd
        data={softwareApplicationJsonLd({ name: tool.name, description: tool.description, path: PATH })}
      />
      <JsonLd data={faqPageJsonLd(FAQS)} />

      <ToolPageHeader name={tool.name} description={tool.description} category={tool.category} />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-10">
          <AudioCostCalculator />

          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">How it works</h2>
            <p className="text-sm text-muted-foreground">
              Audio bills in units unrelated to tokens, which is exactly why it gets left out of
              AI budgets built around LLM pricing alone.
            </p>
            <FormulaBlock>
{`transcription = audio_minutes × price_per_minute
synthesis     = (characters / 1,000,000) × price_per_million_chars
total         = transcription + synthesis

# a full voice turn also includes the LLM call between them`}
            </FormulaBlock>
            <p className="text-sm text-muted-foreground">
              For a voice agent, budget all three legs per conversation turn. Transcription is
              usually the cheapest, synthesis the most variable, and the LLM turn the one that
              scales with how much context you carry between turns.
            </p>
          </section>

          <FAQSection items={FAQS} />
        </div>

        <ToolPageAside tool={tool} />
      </div>
    </Container>
  );
}

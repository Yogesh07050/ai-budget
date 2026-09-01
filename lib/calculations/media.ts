import type { AudioModelPricing, ImageModelPricing } from "@/lib/types";

/**
 * Speech and image-generation costs.
 *
 * These bill in units unrelated to tokens — minutes of audio, characters of
 * speech, images generated — which is why they get left out of AI budgets
 * built purely around LLM tokens.
 */

export interface AudioInput {
  /** Minutes of audio transcribed per month (STT). */
  transcriptionMinutesPerMonth: number;
  /** Characters of text synthesised per month (TTS). */
  synthesisCharactersPerMonth: number;
  sttPricing?: AudioModelPricing;
  ttsPricing?: AudioModelPricing;
}

export interface AudioResult {
  transcriptionCostUsd: number;
  synthesisCostUsd: number;
  totalMonthlyUsd: number;
  costPerAudioHourUsd: number;
  warnings: string[];
}

export function calculateAudioCost(input: AudioInput): AudioResult {
  const warnings: string[] = [];

  const minutes = Math.max(input.transcriptionMinutesPerMonth, 0);
  const characters = Math.max(input.synthesisCharactersPerMonth, 0);

  const sttRate = input.sttPricing?.pricePerMinute ?? 0;
  const ttsRate = input.ttsPricing?.pricePerMillionCharacters ?? 0;

  const transcriptionCostUsd = minutes * sttRate;
  const synthesisCostUsd = (characters / 1_000_000) * ttsRate;

  if (minutes > 0 && characters > 0) {
    warnings.push(
      "A voice application usually also pays for the LLM turn between transcription and speech — add that from the LLM Cost Calculator for a complete figure."
    );
  }
  if (minutes > 10_000) {
    warnings.push(
      "Above roughly 10,000 minutes a month, self-hosting Whisper on a single GPU is often cheaper than per-minute API pricing."
    );
  }

  return {
    transcriptionCostUsd,
    synthesisCostUsd,
    totalMonthlyUsd: transcriptionCostUsd + synthesisCostUsd,
    costPerAudioHourUsd: sttRate * 60,
    warnings,
  };
}

export interface ImageGenInput {
  imagesPerMonth: number;
  pricing: ImageModelPricing;
  /** Images discarded before one is kept — the real multiplier on cost. */
  retriesPerAcceptedImage?: number;
}

export interface ImageGenResult {
  acceptedImages: number;
  totalImagesGenerated: number;
  monthlyCostUsd: number;
  costPerAcceptedImageUsd: number;
  warnings: string[];
}

export function calculateImageGenCost(input: ImageGenInput): ImageGenResult {
  const warnings: string[] = [];

  const accepted = Math.max(input.imagesPerMonth, 0);
  const retries = Math.max(input.retriesPerAcceptedImage ?? 0, 0);
  const totalImagesGenerated = accepted * (1 + retries);

  const monthlyCostUsd = totalImagesGenerated * input.pricing.pricePerImage;

  if (retries === 0) {
    warnings.push(
      "Set a retry rate above zero for a realistic figure — in practice, users regenerate images they don't like, and every attempt bills."
    );
  }
  if (retries >= 2) {
    warnings.push(
      "At this retry rate you are paying for more than three times the images you keep. Prompt presets and negative prompts usually cut this faster than switching models."
    );
  }

  return {
    acceptedImages: accepted,
    totalImagesGenerated,
    monthlyCostUsd,
    costPerAcceptedImageUsd: accepted > 0 ? monthlyCostUsd / accepted : 0,
    warnings,
  };
}

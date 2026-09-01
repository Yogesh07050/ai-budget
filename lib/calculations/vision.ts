/**
 * Image → token conversion.
 *
 * Every provider bills images as input tokens, but each derives the count
 * differently — OpenAI tiles at 512px, Anthropic divides area by 750, Gemini
 * charges flat per tile. Teams routinely under-budget vision workloads by an
 * order of magnitude because they assume "an image is a few hundred tokens".
 */

export type VisionProvider = "openai" | "anthropic" | "google";

export const VISION_PROVIDER_LABELS: Record<VisionProvider, string> = {
  openai: "OpenAI (GPT-4o family)",
  anthropic: "Anthropic (Claude)",
  google: "Google (Gemini)",
};

export interface VisionInput {
  width: number;
  height: number;
  provider: VisionProvider;
  /** OpenAI only: "low" is a flat 85 tokens regardless of size. */
  detail?: "low" | "high";
}

export interface VisionResult {
  tokens: number;
  /** How the number was derived, shown to the user as the working. */
  explanation: string;
  scaledWidth: number;
  scaledHeight: number;
  tiles: number;
  warnings: string[];
}

/** OpenAI: 85 base tokens + 170 per 512px tile after two scaling passes. */
const OPENAI_BASE_TOKENS = 85;
const OPENAI_TILE_TOKENS = 170;
const OPENAI_TILE_PX = 512;
const OPENAI_MAX_DIM = 2048;
const OPENAI_SHORT_SIDE = 768;

/** Anthropic documents tokens ≈ (width × height) / 750. */
const ANTHROPIC_DIVISOR = 750;
const ANTHROPIC_MAX_TOKENS = 1600;

/** Gemini charges a flat 258 tokens per 768px tile. */
const GEMINI_TILE_TOKENS = 258;
const GEMINI_TILE_PX = 768;
const GEMINI_SMALL_IMAGE_PX = 384;

export function calculateImageTokens(input: VisionInput): VisionResult {
  const warnings: string[] = [];
  const width = Math.max(Math.round(input.width), 1);
  const height = Math.max(Math.round(input.height), 1);

  if (input.provider === "openai") {
    if (input.detail === "low") {
      return {
        tokens: OPENAI_BASE_TOKENS,
        explanation: "Low detail is a flat 85 tokens at any resolution — the image is downsampled to a single thumbnail.",
        scaledWidth: OPENAI_TILE_PX,
        scaledHeight: OPENAI_TILE_PX,
        tiles: 0,
        warnings: ["Low detail loses fine text and small objects. Use it only when the image is contextual, not the subject."],
      };
    }

    // Pass 1: fit inside a 2048×2048 square.
    let w = width;
    let h = height;
    if (w > OPENAI_MAX_DIM || h > OPENAI_MAX_DIM) {
      const scale = OPENAI_MAX_DIM / Math.max(w, h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }
    // Pass 2: scale so the shortest side is 768px.
    const shortest = Math.min(w, h);
    if (shortest > OPENAI_SHORT_SIDE) {
      const scale = OPENAI_SHORT_SIDE / shortest;
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }

    const tiles = Math.ceil(w / OPENAI_TILE_PX) * Math.ceil(h / OPENAI_TILE_PX);
    const tokens = OPENAI_BASE_TOKENS + OPENAI_TILE_TOKENS * tiles;

    return {
      tokens,
      explanation: `Scaled to ${w}×${h}, covered by ${tiles} × 512px tiles. 85 base + ${tiles} × 170 = ${tokens} tokens.`,
      scaledWidth: w,
      scaledHeight: h,
      tiles,
      warnings,
    };
  }

  if (input.provider === "anthropic") {
    const raw = Math.ceil((width * height) / ANTHROPIC_DIVISOR);
    const tokens = Math.min(raw, ANTHROPIC_MAX_TOKENS);
    if (raw > ANTHROPIC_MAX_TOKENS) {
      warnings.push(
        `Images above roughly 1150×1150 are resized down; the count is capped near ${ANTHROPIC_MAX_TOKENS} tokens. Sending a larger file wastes bandwidth without adding detail.`
      );
    }
    return {
      tokens,
      explanation: `(${width} × ${height}) ÷ 750 = ${raw} tokens${raw > ANTHROPIC_MAX_TOKENS ? `, capped at ${ANTHROPIC_MAX_TOKENS}` : ""}.`,
      scaledWidth: width,
      scaledHeight: height,
      tiles: 0,
      warnings,
    };
  }

  // Google Gemini.
  if (width <= GEMINI_SMALL_IMAGE_PX && height <= GEMINI_SMALL_IMAGE_PX) {
    return {
      tokens: GEMINI_TILE_TOKENS,
      explanation: `Images up to 384×384 are a single tile: ${GEMINI_TILE_TOKENS} tokens.`,
      scaledWidth: width,
      scaledHeight: height,
      tiles: 1,
      warnings,
    };
  }
  const tiles = Math.ceil(width / GEMINI_TILE_PX) * Math.ceil(height / GEMINI_TILE_PX);
  return {
    tokens: tiles * GEMINI_TILE_TOKENS,
    explanation: `Covered by ${tiles} × 768px tiles at ${GEMINI_TILE_TOKENS} tokens each = ${tiles * GEMINI_TILE_TOKENS} tokens.`,
    scaledWidth: width,
    scaledHeight: height,
    tiles,
    warnings,
  };
}

export const COMMON_IMAGE_SIZES = [
  { label: "Icon / thumbnail (256×256)", width: 256, height: 256 },
  { label: "Small (512×512)", width: 512, height: 512 },
  { label: "Square (1024×1024)", width: 1024, height: 1024 },
  { label: "HD screenshot (1920×1080)", width: 1920, height: 1080 },
  { label: "Retina screenshot (2880×1800)", width: 2880, height: 1800 },
  { label: "Phone photo (4032×3024)", width: 4032, height: 3024 },
  { label: "A4 page scan at 150dpi (1240×1754)", width: 1240, height: 1754 },
];

/**
 * Real tokenization, in the browser.
 *
 * This replaces the old `characters ÷ 4` heuristic, which diverged 15–30%
 * on ordinary English and far worse on code, JSON, and non-Latin scripts —
 * enough for a developer to catch in one comparison against tiktoken and
 * stop trusting every other number on the site.
 *
 * Encodings are loaded on demand (each is a ~2MB vocabulary) so no tokenizer
 * data is in the initial bundle. Only pages that actually count tokens pay
 * for it.
 */

export type EncodingName = "o200k_base" | "cl100k_base" | "p50k_base" | "r50k_base";

export interface TokenizerFamily {
  id: string;
  label: string;
  encoding: EncodingName;
  /** True when this is the model's real tokenizer, not an approximation. */
  exact: boolean;
  /**
   * Multiplier applied to the reference count for families whose tokenizer
   * is not publicly available. Derived from published token counts on
   * comparable English text; clearly surfaced as an estimate in the UI.
   */
  calibration?: number;
  note?: string;
}

export const TOKENIZER_FAMILIES: TokenizerFamily[] = [
  {
    id: "gpt-4o",
    label: "GPT-4o / GPT-4.1 / o-series",
    encoding: "o200k_base",
    exact: true,
  },
  {
    id: "gpt-4",
    label: "GPT-4 / GPT-3.5 Turbo",
    encoding: "cl100k_base",
    exact: true,
  },
  {
    id: "text-embedding-3",
    label: "OpenAI embeddings (v3)",
    encoding: "cl100k_base",
    exact: true,
  },
  {
    id: "claude",
    label: "Claude (Opus / Sonnet / Haiku)",
    encoding: "o200k_base",
    exact: false,
    calibration: 1.15,
    note: "Anthropic does not publish a local tokenizer. This is a calibrated estimate — Claude typically produces ~15% more tokens than o200k on English prose. Use Anthropic's count-tokens API endpoint when you need an exact figure.",
  },
  {
    id: "gemini",
    label: "Gemini",
    encoding: "o200k_base",
    exact: false,
    calibration: 1.05,
    note: "Google's SentencePiece vocabulary is not available client-side. This is a calibrated estimate; use the countTokens API for exact figures.",
  },
  {
    id: "llama",
    label: "Llama 3 / Mistral",
    encoding: "cl100k_base",
    exact: false,
    calibration: 1.1,
    note: "Llama 3 uses a 128K-entry BPE vocabulary close in behaviour to cl100k. This is a calibrated estimate.",
  },
];

export function findFamily(id: string): TokenizerFamily {
  return TOKENIZER_FAMILIES.find((f) => f.id === id) ?? TOKENIZER_FAMILIES[0];
}

interface Encoder {
  encode: (text: string) => number[];
  decode: (tokens: number[]) => string;
}

const encoderCache = new Map<EncodingName, Encoder>();
const loadingCache = new Map<EncodingName, Promise<Encoder>>();

/**
 * Dynamically imports an encoding, caching both the in-flight promise and
 * the result so concurrent callers share one download.
 */
export async function loadEncoder(encoding: EncodingName): Promise<Encoder> {
  const cached = encoderCache.get(encoding);
  if (cached) return cached;

  const inFlight = loadingCache.get(encoding);
  if (inFlight) return inFlight;

  const promise = (async (): Promise<Encoder> => {
    // The specifier must be statically analysable per-branch for the bundler
    // to split these into separate chunks.
    let mod: Encoder;
    switch (encoding) {
      case "o200k_base":
        mod = await import("gpt-tokenizer/encoding/o200k_base");
        break;
      case "cl100k_base":
        mod = await import("gpt-tokenizer/encoding/cl100k_base");
        break;
      case "p50k_base":
        mod = await import("gpt-tokenizer/encoding/p50k_base");
        break;
      case "r50k_base":
        mod = await import("gpt-tokenizer/encoding/r50k_base");
        break;
    }
    encoderCache.set(encoding, mod);
    loadingCache.delete(encoding);
    return mod;
  })();

  loadingCache.set(encoding, promise);
  return promise;
}

export interface TokenizationResult {
  /** Token count for the selected family, after any calibration. */
  tokens: number;
  /** Raw count from the underlying encoding, before calibration. */
  rawTokens: number;
  characters: number;
  words: number;
  /** Bytes of UTF-8 — relevant for rate limits expressed in bytes. */
  bytes: number;
  charactersPerToken: number;
  tokensPerWord: number;
  exact: boolean;
}

export async function countTokens(text: string, familyId: string): Promise<TokenizationResult> {
  const family = findFamily(familyId);
  const encoder = await loadEncoder(family.encoding);

  const rawTokens = text.length === 0 ? 0 : encoder.encode(text).length;
  const tokens = family.exact ? rawTokens : Math.ceil(rawTokens * (family.calibration ?? 1));

  const characters = text.length;
  const trimmed = text.trim();
  const words = trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
  const bytes = new TextEncoder().encode(text).length;

  return {
    tokens,
    rawTokens,
    characters,
    words,
    bytes,
    charactersPerToken: tokens > 0 ? characters / tokens : 0,
    tokensPerWord: words > 0 ? tokens / words : 0,
    exact: family.exact,
  };
}

export interface TokenPiece {
  id: number;
  text: string;
}

/**
 * Token-by-token breakdown for the visual playground. Capped because
 * rendering a span per token stops being useful — and stops being fast —
 * long before a novel-length input.
 */
export const MAX_VISUALISED_TOKENS = 2000;

export async function tokenizePieces(
  text: string,
  familyId: string
): Promise<{ pieces: TokenPiece[]; truncated: boolean; total: number }> {
  const family = findFamily(familyId);
  const encoder = await loadEncoder(family.encoding);

  if (text.length === 0) return { pieces: [], truncated: false, total: 0 };

  const ids = encoder.encode(text);
  const visible = ids.slice(0, MAX_VISUALISED_TOKENS);

  const pieces = visible.map((id) => ({ id, text: encoder.decode([id]) }));

  return {
    pieces,
    truncated: ids.length > MAX_VISUALISED_TOKENS,
    total: ids.length,
  };
}

/**
 * Counts the tokens a JSON tool/function schema adds to every single request.
 * Providers serialise tool definitions into the prompt, so a large schema is
 * a fixed tax on every call — one of the least-noticed line items in an
 * agent's bill.
 */
export async function countSchemaTokens(
  schemaJson: string,
  familyId: string
): Promise<{ tokens: number; valid: boolean; toolCount: number; error?: string }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(schemaJson);
  } catch (error) {
    return {
      tokens: 0,
      valid: false,
      toolCount: 0,
      error: error instanceof Error ? error.message : "Invalid JSON",
    };
  }

  const toolCount = Array.isArray(parsed) ? parsed.length : 1;
  // Re-serialise without whitespace: providers transmit the structure, not
  // your file's indentation, so pretty-printing should not inflate the count.
  const normalised = JSON.stringify(parsed);
  const { tokens } = await countTokens(normalised, familyId);

  return { tokens, valid: true, toolCount };
}

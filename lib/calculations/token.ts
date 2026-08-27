export interface TokenEstimate {
  characters: number;
  words: number;
  estimatedTokens: number;
  tokensPerWord: number;
}

// Character-based heuristic: ~4 characters per token for English text.
// This is NOT exact tokenization. It approximates common BPE tokenizers
// (e.g. GPT-family) reasonably well for typical English prose, but will
// diverge for code, non-English text, or unusual formatting.
const CHARS_PER_TOKEN = 4;

export function estimateTokens(text: string): TokenEstimate {
  const characters = text.length;
  const words = text.trim().length === 0 ? 0 : text.trim().split(/\s+/).length;
  const estimatedTokens = characters === 0 ? 0 : Math.ceil(characters / CHARS_PER_TOKEN);
  const tokensPerWord = words === 0 ? 0 : estimatedTokens / words;

  return {
    characters,
    words,
    estimatedTokens,
    tokensPerWord,
  };
}

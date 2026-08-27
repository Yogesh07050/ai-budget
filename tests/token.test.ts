import { describe, expect, it } from "vitest";
import { estimateTokens } from "@/lib/calculations/token";

describe("estimateTokens", () => {
  it("returns zeros for empty text", () => {
    const result = estimateTokens("");
    expect(result).toEqual({ characters: 0, words: 0, estimatedTokens: 0, tokensPerWord: 0 });
  });

  it("estimates tokens from character count", () => {
    const result = estimateTokens("a".repeat(400));
    expect(result.characters).toBe(400);
    expect(result.estimatedTokens).toBe(100);
  });

  it("counts words by whitespace", () => {
    const result = estimateTokens("the quick brown fox");
    expect(result.words).toBe(4);
  });

  it("rounds up partial tokens", () => {
    const result = estimateTokens("abc");
    expect(result.estimatedTokens).toBe(1);
  });

  it("handles whitespace-only text as zero words", () => {
    const result = estimateTokens("   ");
    expect(result.words).toBe(0);
  });
});

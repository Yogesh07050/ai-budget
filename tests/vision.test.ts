import { describe, expect, it } from "vitest";
import { calculateImageTokens } from "@/lib/calculations/vision";

describe("calculateImageTokens", () => {
  it("charges a flat 85 tokens for OpenAI low detail, whatever the size", () => {
    const small = calculateImageTokens({ width: 100, height: 100, provider: "openai", detail: "low" });
    const huge = calculateImageTokens({ width: 4000, height: 3000, provider: "openai", detail: "low" });
    expect(small.tokens).toBe(85);
    expect(huge.tokens).toBe(85);
  });

  it("tiles a 512x512 image into a single OpenAI tile", () => {
    const result = calculateImageTokens({ width: 512, height: 512, provider: "openai", detail: "high" });
    expect(result.tiles).toBe(1);
    expect(result.tokens).toBe(85 + 170);
  });

  it("scales an oversized image down before tiling", () => {
    const result = calculateImageTokens({
      width: 4032,
      height: 3024,
      provider: "openai",
      detail: "high",
    });
    // Shortest side is normalised to 768px.
    expect(Math.min(result.scaledWidth, result.scaledHeight)).toBe(768);
    expect(result.tokens).toBeLessThan(2000);
  });

  it("uses area ÷ 750 for Anthropic", () => {
    const result = calculateImageTokens({ width: 750, height: 1000, provider: "anthropic" });
    expect(result.tokens).toBe(1000);
  });

  it("caps Anthropic counts for very large images", () => {
    const result = calculateImageTokens({ width: 4000, height: 4000, provider: "anthropic" });
    expect(result.tokens).toBe(1600);
    expect(result.warnings.join(" ")).toMatch(/capped/i);
  });

  it("treats a small image as one Gemini tile", () => {
    const result = calculateImageTokens({ width: 300, height: 300, provider: "google" });
    expect(result.tokens).toBe(258);
    expect(result.tiles).toBe(1);
  });

  it("tiles larger Gemini images at 768px", () => {
    const result = calculateImageTokens({ width: 1536, height: 768, provider: "google" });
    expect(result.tiles).toBe(2);
    expect(result.tokens).toBe(516);
  });

  it("never returns a non-finite count for degenerate dimensions", () => {
    for (const provider of ["openai", "anthropic", "google"] as const) {
      const result = calculateImageTokens({ width: 0, height: 0, provider, detail: "high" });
      expect(Number.isFinite(result.tokens)).toBe(true);
      expect(result.tokens).toBeGreaterThan(0);
    }
  });
});

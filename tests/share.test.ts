import { describe, expect, it } from "vitest";
import { encodeShareState, decodeShareState } from "@/lib/share";

const defaults = { model: "openai:gpt-4o", tokens: 1000, cached: false };

describe("encodeShareState", () => {
  it("omits values that match their default, keeping links short", () => {
    expect(encodeShareState({ ...defaults }, defaults)).toBe("");
  });

  it("includes only what actually changed", () => {
    const query = encodeShareState({ ...defaults, tokens: 5000 }, defaults);
    expect(query).toBe("tokens=5000");
  });

  it("encodes several changed values", () => {
    const query = encodeShareState(
      { model: "anthropic:claude-opus-5", tokens: 2000, cached: true },
      defaults
    );
    const params = new URLSearchParams(query);
    expect(params.get("model")).toBe("anthropic:claude-opus-5");
    expect(params.get("tokens")).toBe("2000");
    expect(params.get("cached")).toBe("true");
  });
});

describe("decodeShareState", () => {
  it("falls back to defaults when the query is empty", () => {
    expect(decodeShareState("", defaults)).toEqual(defaults);
  });

  it("round-trips an encoded state", () => {
    const state = { model: "google:gemini-2.5-flash", tokens: 4321, cached: true };
    expect(decodeShareState(encodeShareState(state, defaults), defaults)).toEqual(state);
  });

  it("coerces to the type of the default rather than trusting the URL", () => {
    const result = decodeShareState("tokens=9000&cached=1", defaults);
    expect(result.tokens).toBe(9000);
    expect(typeof result.tokens).toBe("number");
    expect(result.cached).toBe(true);
  });

  it("ignores a non-numeric value where a number is expected", () => {
    const result = decodeShareState("tokens=notanumber", defaults);
    expect(result.tokens).toBe(defaults.tokens);
  });

  it("ignores keys that are not part of the calculator's state", () => {
    const result = decodeShareState("tokens=50&evil=payload", defaults);
    expect(result).toEqual({ ...defaults, tokens: 50 });
    expect("evil" in result).toBe(false);
  });

  it("caps string length so a crafted link cannot bloat state", () => {
    const long = "x".repeat(10_000);
    const result = decodeShareState(`model=${long}`, defaults);
    expect(result.model.length).toBe(2000);
  });
});

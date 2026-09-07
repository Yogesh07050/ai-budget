"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SelectInput } from "@/components/ui/SelectInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { Badge } from "@/components/ui/Badge";
import { ResetButton } from "@/components/ui/ResetButton";
import { CopyButton } from "@/components/ui/CopyButton";
import { RankBarChart } from "@/components/ui/charts/RankBarChart";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  TOKENIZER_FAMILIES,
  findFamily,
  countTokens,
  tokenizePieces,
  MAX_VISUALISED_TOKENS,
  type TokenPiece,
  type TokenizationResult,
} from "@/lib/tokenizer";
import { MODEL_PRICING } from "@/lib/pricing/models";
import { formatNumber } from "@/lib/utils/format";
import { trackToolCalculation, trackToolView, trackCopyResult } from "@/lib/analytics";

const SAMPLE_TEXT = `You are a helpful assistant for a logistics company.
Answer using only the provided context. If the answer is not in the
context, say "I don't know".

Context: Shipment #4192 departed Rotterdam on 2026-03-04 and is
expected in Mumbai on 2026-03-21.`;

/**
 * Token colouring cycles through a fixed set of tints. This is decoration
 * for boundary-spotting, not data encoding — adjacent tokens simply need to
 * look different, so a repeating cycle is correct here.
 */
const TOKEN_TINTS = [
  "bg-blue-500/15",
  "bg-emerald-500/15",
  "bg-amber-500/15",
  "bg-pink-500/15",
  "bg-violet-500/15",
];

export function TokenizerPlayground() {
  const { format } = useCurrency();
  const [text, setText] = useState(SAMPLE_TEXT);
  const [familyId, setFamilyId] = useState("gpt-4o");
  const [showTokens, setShowTokens] = useState(true);

  // One piece of state keyed by the input that produced it. Loading is then
  // derived — `data.key !== currentKey` — rather than being a separate flag
  // set at the top of the effect, which would both trigger a cascading render
  // and briefly report "done" for input that hasn't been counted yet.
  const [data, setData] = useState<{
    key: string;
    result: TokenizationResult;
    pieces: TokenPiece[];
    truncated: boolean;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const family = findFamily(familyId);
  // NUL separates the fields so no text can forge a different key.
  const currentKey = `${familyId}\u0000${text}`;
  const fresh = data?.key === currentKey ? data : null;
  const result = fresh?.result ?? null;
  const pieces = fresh?.pieces ?? [];
  const truncated = fresh?.truncated ?? false;
  const loading = !fresh && !error;

  useEffect(() => {
    trackToolView("tokenizer-playground");
  }, []);

  // The tokenizer vocabulary is a lazily-loaded ~2MB chunk, so counting is
  // async. Each run is guarded by `cancelled` so fast typing can't let an
  // earlier, slower result overwrite a later one.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [counts, visual] = await Promise.all([
          countTokens(text, familyId),
          tokenizePieces(text, familyId),
        ]);
        if (cancelled) return;
        setData({
          key: `${familyId}\u0000${text}`,
          result: counts,
          pieces: visual.pieces,
          truncated: visual.truncated,
        });
        setError(null);
        trackToolCalculation("tokenizer-playground");
      } catch {
        if (cancelled) return;
        setError("Could not load the tokenizer. Check your connection and try again.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [text, familyId]);

  const costRows = useMemo(() => {
    if (!result) return [];
    return MODEL_PRICING.filter((m) => m.verified)
      .map((m) => ({
        label: m.displayName,
        sublabel: m.providerName,
        // Cost of sending this text once as input.
        valueUsd: (result.tokens * m.inputPricePerMillionTokens) / 1_000_000,
      }))
      .sort((a, b) => a.valueUsd - b.valueUsd);
  }, [result]);

  return (
    <Card>
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
          <SelectInput
            id="tokenizer-family"
            label="Model family"
            value={familyId}
            onChange={setFamilyId}
            options={TOKENIZER_FAMILIES.map((f) => ({ value: f.id, label: f.label }))}
          />
          <div className="pb-1">
            {family.exact ? (
              <Badge className="border-success-border bg-success text-success-foreground">
                Exact tokenizer
              </Badge>
            ) : (
              <Badge className="border-warning-border bg-warning text-warning-foreground">
                Calibrated estimate
              </Badge>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="tokenizer-text" className="mb-1.5 block text-sm font-medium text-foreground">
            Your text
          </label>
          <textarea
            id="tokenizer-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            spellCheck={false}
            placeholder="Paste a prompt, a document, or some code…"
            className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground outline-none transition-colors focus:border-accent"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Runs entirely in your browser — the text never leaves this page.
          </p>
        </div>

        {error && <InfoBox tone="error">{error}</InfoBox>}

        {result && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Tokens" value={formatNumber(result.tokens)} emphasis />
              <Stat label="Characters" value={formatNumber(result.characters)} />
              <Stat label="Words" value={formatNumber(result.words)} />
              <Stat label="Chars / token" value={result.charactersPerToken.toFixed(2)} />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Token boundaries</h3>
                <button
                  type="button"
                  onClick={() => setShowTokens((v) => !v)}
                  className="text-xs font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground"
                  aria-expanded={showTokens}
                >
                  {showTokens ? "Hide" : "Show"}
                </button>
              </div>

              {showTokens && (
                <div className="max-h-64 overflow-auto rounded-md border border-border bg-muted p-3 font-mono text-sm leading-7">
                  {loading && pieces.length === 0 ? (
                    // The vocabulary is a ~2MB lazy chunk. A skeleton shaped
                    // like the eventual token pills reads as "working" rather
                    // than "broken", which a bare line of text does not.
                    <div aria-live="polite" aria-busy="true">
                      <span className="sr-only">Loading the tokenizer vocabulary…</span>
                      <div className="flex flex-wrap gap-1.5">
                        {[8, 5, 11, 4, 7, 9, 3, 6, 10, 5, 8, 4].map((w, i) => (
                          <span
                            key={i}
                            aria-hidden="true"
                            style={{ width: `${w * 8}px` }}
                            className="h-5 animate-pulse rounded-sm bg-border"
                          />
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground">
                        Downloading the tokenizer vocabulary — this happens once per visit.
                      </p>
                    </div>
                  ) : pieces.length === 0 ? (
                    <span className="text-muted-foreground">Type something above to see its tokens.</span>
                  ) : (
                    <>
                      {pieces.map((piece, i) => (
                        <span
                          key={`${piece.id}-${i}`}
                          title={`Token ID ${piece.id}`}
                          className={`${TOKEN_TINTS[i % TOKEN_TINTS.length]} rounded-sm px-0.5 text-foreground`}
                        >
                          {/* Make whitespace visible without changing the count. */}
                          {piece.text.replace(/\n/g, "↵\n")}
                        </span>
                      ))}
                      {truncated && (
                        <span className="ml-1 text-muted-foreground">
                          … showing the first {formatNumber(MAX_VISUALISED_TOKENS)} tokens of{" "}
                          {formatNumber(result.rawTokens)}.
                        </span>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                Cost to send this text once, as input
              </h3>
              <RankBarChart items={costRows} format={(usd) => format(usd)} />
            </div>

            {!family.exact && family.note && <InfoBox tone="warning">{family.note}</InfoBox>}

            <InfoBox tone="info">
              Token counts come from the real BPE tokenizer, not a characters-per-token
              approximation. Code, JSON, and non-English text tokenize very differently from
              prose — which is exactly where estimates go wrong.
            </InfoBox>

            <div className="flex flex-wrap gap-3">
              <CopyButton
                getText={() =>
                  `${formatNumber(result.tokens)} tokens (${family.label}) — counted with AI Budget`
                }
                onCopy={() => trackCopyResult("tokenizer-playground")}
                label="Copy count"
              />
              <ResetButton onClick={() => setText(SAMPLE_TEXT)} />
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

function Stat({ label, value, emphasis }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div
      className={
        emphasis
          ? "rounded-md border border-accent/30 bg-accent-soft p-3"
          : "rounded-md border border-border bg-muted p-3"
      }
    >
      <div
        className={`text-xs font-medium uppercase tracking-wide ${
          emphasis ? "text-accent" : "text-muted-foreground"
        }`}
      >
        {label}
      </div>
      <div className="mt-0.5 text-xl font-semibold tabular-nums text-foreground">{value}</div>
    </div>
  );
}

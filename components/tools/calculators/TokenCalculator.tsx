"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { TextareaInput } from "@/components/ui/TextareaInput";
import { ResultGrid } from "@/components/ui/ResultGrid";
import { CopyButton } from "@/components/ui/CopyButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { InfoBox } from "@/components/ui/InfoBox";
import { estimateTokens } from "@/lib/calculations/token";
import { formatNumber } from "@/lib/utils/format";
import { trackToolCalculation, trackToolView, trackCopyResult } from "@/lib/analytics";

const SAMPLE_TEXT =
  "Paste a prompt, document, or conversation here to estimate how many tokens it will use.";

export function TokenCalculator() {
  const [text, setText] = useState("");

  useEffect(() => {
    trackToolView("token-calculator");
  }, []);

  const result = useMemo(() => estimateTokens(text), [text]);

  useEffect(() => {
    if (text.length > 0) trackToolCalculation("token-calculator");
  }, [text]);

  return (
    <Card>
      <div className="space-y-5">
        <TextareaInput
          id="token-input"
          label="Text"
          value={text}
          onChange={setText}
          placeholder={SAMPLE_TEXT}
          rows={10}
          helpText="Your input is processed in your browser and never sent to a server."
        />

        <ResultGrid
          items={[
            { label: "Characters", value: formatNumber(result.characters) },
            { label: "Words", value: formatNumber(result.words) },
            { label: "Estimated tokens", value: formatNumber(result.estimatedTokens), emphasis: true },
            {
              label: "Tokens / word",
              value: result.words > 0 ? result.tokensPerWord.toFixed(2) : "—",
            },
          ]}
        />

        <InfoBox tone="info">
          This is an <strong>estimated token count</strong> based on a character-based
          heuristic. Exact token counts depend on the tokenizer used by the selected model.
        </InfoBox>

        <div className="flex gap-3">
          <CopyButton
            getText={() => `${result.estimatedTokens} estimated tokens`}
            onCopy={() => trackCopyResult("token-calculator")}
          />
          <ResetButton onClick={() => setText("")} />
        </div>
      </div>
    </Card>
  );
}

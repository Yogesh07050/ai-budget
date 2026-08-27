"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { NumberInput } from "@/components/ui/NumberInput";
import { ResultGrid } from "@/components/ui/ResultGrid";
import { CopyButton } from "@/components/ui/CopyButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { InfoBox } from "@/components/ui/InfoBox";
import { validateNumberInput } from "@/lib/validation/number";
import { calculateContextUsage } from "@/lib/calculations/context";
import { formatNumber, formatPercentage } from "@/lib/utils/format";
import { trackToolCalculation, trackToolView, trackCopyResult } from "@/lib/analytics";

const DEFAULTS = {
  systemPrompt: "500",
  userPrompt: "300",
  conversation: "2000",
  retrieved: "1500",
  tools: "200",
  contextLimit: "128000",
};

const STATUS_TONE = { ok: "success", high: "warning", over: "error" } as const;
const STATUS_LABEL = { ok: "Within limit", high: "High usage", over: "Over limit" } as const;

export function ContextWindowCalculator() {
  const [systemPrompt, setSystemPrompt] = useState(DEFAULTS.systemPrompt);
  const [userPrompt, setUserPrompt] = useState(DEFAULTS.userPrompt);
  const [conversation, setConversation] = useState(DEFAULTS.conversation);
  const [retrieved, setRetrieved] = useState(DEFAULTS.retrieved);
  const [tools, setTools] = useState(DEFAULTS.tools);
  const [contextLimit, setContextLimit] = useState(DEFAULTS.contextLimit);

  useEffect(() => {
    trackToolView("context-window-calculator");
  }, []);

  const fields = {
    systemPrompt: validateNumberInput(systemPrompt, "System prompt tokens", { allowZero: true }),
    userPrompt: validateNumberInput(userPrompt, "User prompt tokens", { allowZero: true }),
    conversation: validateNumberInput(conversation, "Conversation tokens", { allowZero: true }),
    retrieved: validateNumberInput(retrieved, "Retrieved context tokens", { allowZero: true }),
    tools: validateNumberInput(tools, "Tool/function tokens", { allowZero: true }),
    contextLimit: validateNumberInput(contextLimit, "Model context limit", { allowZero: false }),
  };

  const hasError = Object.values(fields).some((f) => f.error);

  const result = useMemo(() => {
    if (hasError) return null;
    return calculateContextUsage({
      systemPromptTokens: fields.systemPrompt.value,
      userPromptTokens: fields.userPrompt.value,
      conversationTokens: fields.conversation.value,
      retrievedContextTokens: fields.retrieved.value,
      toolTokens: fields.tools.value,
      contextLimit: fields.contextLimit.value,
    });
  }, [
    hasError,
    fields.systemPrompt.value,
    fields.userPrompt.value,
    fields.conversation.value,
    fields.retrieved.value,
    fields.tools.value,
    fields.contextLimit.value,
  ]);

  useEffect(() => {
    if (result) trackToolCalculation("context-window-calculator");
  }, [result]);

  function reset() {
    setSystemPrompt(DEFAULTS.systemPrompt);
    setUserPrompt(DEFAULTS.userPrompt);
    setConversation(DEFAULTS.conversation);
    setRetrieved(DEFAULTS.retrieved);
    setTools(DEFAULTS.tools);
    setContextLimit(DEFAULTS.contextLimit);
  }

  return (
    <Card>
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <NumberInput
            id="ctx-system"
            label="System prompt tokens"
            value={systemPrompt}
            onChange={setSystemPrompt}
            min={0}
            error={fields.systemPrompt.error}
          />
          <NumberInput
            id="ctx-user"
            label="User prompt tokens"
            value={userPrompt}
            onChange={setUserPrompt}
            min={0}
            error={fields.userPrompt.error}
          />
          <NumberInput
            id="ctx-conversation"
            label="Conversation history tokens"
            value={conversation}
            onChange={setConversation}
            min={0}
            error={fields.conversation.error}
          />
          <NumberInput
            id="ctx-retrieved"
            label="Retrieved context tokens"
            value={retrieved}
            onChange={setRetrieved}
            min={0}
            error={fields.retrieved.error}
          />
          <NumberInput
            id="ctx-tools"
            label="Tool / function tokens"
            value={tools}
            onChange={setTools}
            min={0}
            error={fields.tools.error}
          />
          <NumberInput
            id="ctx-limit"
            label="Model context limit"
            value={contextLimit}
            onChange={setContextLimit}
            min={1}
            error={fields.contextLimit.error}
          />
        </div>

        {result && (
          <>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={
                  result.status === "over"
                    ? "h-full bg-error-foreground"
                    : result.status === "high"
                      ? "h-full bg-warning-foreground"
                      : "h-full bg-success-foreground"
                }
                style={{ width: `${Math.min(100, result.usagePercentage)}%` }}
              />
            </div>

            <ResultGrid
              items={[
                { label: "Total tokens", value: formatNumber(result.totalTokens) },
                { label: "Remaining tokens", value: formatNumber(result.remainingTokens) },
                {
                  label: "Usage",
                  value: formatPercentage(result.usagePercentage),
                  emphasis: true,
                },
                { label: "Remaining", value: formatPercentage(result.remainingPercentage) },
              ]}
            />

            <InfoBox tone={STATUS_TONE[result.status]}>
              {STATUS_LABEL[result.status]}. Practical usable context depends on the model and
              application — high usage isn&apos;t automatically unsafe, but leaves less room for
              output and follow-up turns.
            </InfoBox>
          </>
        )}

        <div className="flex gap-3">
          <CopyButton
            getText={() =>
              result ? `Context usage: ${formatPercentage(result.usagePercentage)}` : ""
            }
            onCopy={() => trackCopyResult("context-window-calculator")}
          />
          <ResetButton onClick={reset} />
        </div>
      </div>
    </Card>
  );
}

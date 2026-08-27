export interface ContextUsageInput {
  systemPromptTokens: number;
  userPromptTokens: number;
  conversationTokens: number;
  retrievedContextTokens: number;
  toolTokens: number;
  contextLimit: number;
}

export interface ContextUsageResult {
  totalTokens: number;
  remainingTokens: number;
  usagePercentage: number;
  remainingPercentage: number;
  status: "ok" | "high" | "over";
  warnings: string[];
}

export function calculateContextUsage(input: ContextUsageInput): ContextUsageResult {
  const {
    systemPromptTokens,
    userPromptTokens,
    conversationTokens,
    retrievedContextTokens,
    toolTokens,
    contextLimit,
  } = input;

  const totalTokens = [
    systemPromptTokens,
    userPromptTokens,
    conversationTokens,
    retrievedContextTokens,
    toolTokens,
  ].reduce((sum, value) => sum + Math.max(0, value), 0);

  const warnings: string[] = [];

  if (contextLimit <= 0) {
    return {
      totalTokens,
      remainingTokens: 0,
      usagePercentage: 0,
      remainingPercentage: 0,
      status: "over",
      warnings: ["Model context limit must be greater than zero."],
    };
  }

  const remainingTokens = contextLimit - totalTokens;
  const usagePercentage = (totalTokens / contextLimit) * 100;
  const remainingPercentage = Math.max(0, 100 - usagePercentage);

  let status: ContextUsageResult["status"] = "ok";
  if (totalTokens > contextLimit) {
    status = "over";
    warnings.push(
      "Total tokens exceed the model's context limit. This request would likely be truncated or rejected."
    );
  } else if (usagePercentage >= 80) {
    status = "high";
  }

  return {
    totalTokens,
    remainingTokens: Math.max(0, remainingTokens),
    usagePercentage,
    remainingPercentage,
    status,
    warnings,
  };
}

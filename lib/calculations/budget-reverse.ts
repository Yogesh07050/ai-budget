import { MODEL_PRICING } from "@/lib/pricing/models";
import type { ModelPricing } from "@/lib/types";

/**
 * The inverse calculator: "I have $X a month — what can I actually build?"
 *
 * Every other tool asks for token counts the user does not know yet. This one
 * asks for the single number they always know (their budget) and answers in
 * units they understand (conversations, users, documents).
 */

export interface WorkloadShape {
  id: string;
  name: string;
  description: string;
  inputTokens: number;
  outputTokens: number;
  /** Requests one active user makes per month. */
  requestsPerUserPerMonth: number;
  unitLabel: string;
}

export const WORKLOAD_SHAPES: WorkloadShape[] = [
  {
    id: "chatbot",
    name: "Support chatbot",
    description: "Short questions, short answers, some context.",
    inputTokens: 800,
    outputTokens: 350,
    requestsPerUserPerMonth: 20,
    unitLabel: "conversations",
  },
  {
    id: "rag",
    name: "RAG document Q&A",
    description: "Retrieved chunks make the prompt large.",
    inputTokens: 4000,
    outputTokens: 500,
    requestsPerUserPerMonth: 15,
    unitLabel: "questions",
  },
  {
    id: "summarizer",
    name: "Document summarizer",
    description: "Long input, compact output.",
    inputTokens: 12_000,
    outputTokens: 800,
    requestsPerUserPerMonth: 10,
    unitLabel: "documents",
  },
  {
    id: "classifier",
    name: "Classification / extraction",
    description: "Tiny prompts at very high volume.",
    inputTokens: 400,
    outputTokens: 60,
    requestsPerUserPerMonth: 200,
    unitLabel: "items",
  },
  {
    id: "code",
    name: "Code assistant",
    description: "Large file context, substantial generated output.",
    inputTokens: 8000,
    outputTokens: 1200,
    requestsPerUserPerMonth: 60,
    unitLabel: "completions",
  },
  {
    id: "agent",
    name: "Multi-step agent",
    description: "Context re-sent each step — costs multiply fast.",
    inputTokens: 25_000,
    outputTokens: 2000,
    requestsPerUserPerMonth: 8,
    unitLabel: "agent runs",
  },
];

export interface BudgetCapacityRow {
  model: ModelPricing;
  costPerRequestUsd: number;
  requestsPerMonth: number;
  usersSupported: number;
  costPerUserUsd: number;
}

export interface BudgetCapacityResult {
  rows: BudgetCapacityRow[];
  shape: WorkloadShape;
  /** Cheapest and most expensive requests-per-month, for the headline range. */
  bestCase: BudgetCapacityRow | null;
  worstCase: BudgetCapacityRow | null;
  warnings: string[];
}

export function calculateBudgetCapacity(
  monthlyBudgetUsd: number,
  shape: WorkloadShape,
  /** Reserve part of the budget for infra so the answer isn't pure API tokens. */
  infraReserveFraction = 0.2
): BudgetCapacityResult {
  const warnings: string[] = [];
  const budget = Math.max(monthlyBudgetUsd, 0);
  const usable = budget * (1 - Math.min(Math.max(infraReserveFraction, 0), 0.9));

  const rows = MODEL_PRICING.map((model) => {
    const costPerRequestUsd =
      (shape.inputTokens * model.inputPricePerMillionTokens +
        shape.outputTokens * model.outputPricePerMillionTokens) /
      1_000_000;

    const requestsPerMonth = costPerRequestUsd > 0 ? usable / costPerRequestUsd : 0;
    const usersSupported =
      shape.requestsPerUserPerMonth > 0 ? requestsPerMonth / shape.requestsPerUserPerMonth : 0;

    return {
      model,
      costPerRequestUsd,
      requestsPerMonth,
      usersSupported,
      costPerUserUsd: costPerRequestUsd * shape.requestsPerUserPerMonth,
    };
  }).sort((a, b) => b.requestsPerMonth - a.requestsPerMonth);

  if (budget > 0) {
    warnings.push(
      `${(infraReserveFraction * 100).toFixed(0)}% of the budget is reserved for infrastructure (vector DB, hosting, storage), leaving $${usable.toFixed(2)} for model calls.`
    );
  }
  if (shape.id === "agent") {
    warnings.push(
      "Agent runs re-send their context every step, so real cost typically lands well above this per-run figure. Use the Agent Cost Calculator for an honest number."
    );
  }

  return {
    rows,
    shape,
    bestCase: rows[0] ?? null,
    worstCase: rows[rows.length - 1] ?? null,
    warnings,
  };
}

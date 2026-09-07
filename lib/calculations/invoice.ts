import { MODEL_PRICING, findModelByKey, blendedPricePerMillion } from "@/lib/pricing/models";
import type { ModelPricing } from "@/lib/types";

/**
 * Usage-export analysis.
 *
 * Every other tool here estimates a cost that hasn't happened yet. This one
 * reads what already did: paste the usage CSV your provider exports, and get
 * back where the money actually went and which levers would move it.
 *
 * Parsing is deliberately forgiving about column names, because OpenAI,
 * Anthropic, and Google all export different headers and users should not
 * have to reshape a file before getting an answer.
 */

export interface UsageRow {
  date: string | null;
  model: string;
  inputTokens: number;
  outputTokens: number;
  requests: number;
}

export interface ParsedUsage {
  rows: UsageRow[];
  /** Header names we could not map, surfaced so the user knows what was ignored. */
  ignoredColumns: string[];
  errors: string[];
  warnings: string[];
}

/**
 * Header aliases, lowercased and stripped of non-alphanumerics before
 * matching, so "n_context_tokens_total" and "Input Tokens" both resolve.
 */
const COLUMN_ALIASES: Record<keyof Omit<UsageRow, "date"> | "date", string[]> = {
  date: ["date", "timestamp", "day", "starttime", "createdat", "period", "usagedate"],
  model: ["model", "modelname", "modelid", "snapshotid", "engine"],
  inputTokens: [
    "ncontexttokenstotal",
    "inputtokens",
    "prompttokens",
    "contexttokens",
    "ninputtokens",
    "inputtokencount",
    "input",
  ],
  outputTokens: [
    "ngeneratedtokenstotal",
    "outputtokens",
    "completiontokens",
    "generatedtokens",
    "noutputtokens",
    "outputtokencount",
    "output",
  ],
  requests: ["nrequests", "requests", "numrequests", "calls", "count", "requestcount"],
};

function normalise(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Splits a CSV line, honouring double-quoted fields containing commas. */
function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      // A doubled quote inside a quoted field is a literal quote.
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseUsageCsv(text: string): ParsedUsage {
  const errors: string[] = [];
  const warnings: string[] = [];
  const rows: UsageRow[] = [];

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { rows, ignoredColumns: [], errors: ["No data provided."], warnings };
  }
  if (lines.length === 1) {
    return {
      rows,
      ignoredColumns: [],
      errors: ["Only a header row was found — no usage data to analyse."],
      warnings,
    };
  }

  const headers = splitCsvLine(lines[0]);
  const normalisedHeaders = headers.map(normalise);

  const indexOf = (field: keyof typeof COLUMN_ALIASES): number =>
    normalisedHeaders.findIndex((h) => COLUMN_ALIASES[field].includes(h));

  const dateIdx = indexOf("date");
  const modelIdx = indexOf("model");
  const inputIdx = indexOf("inputTokens");
  const outputIdx = indexOf("outputTokens");
  const requestsIdx = indexOf("requests");

  if (inputIdx === -1 && outputIdx === -1) {
    return {
      rows,
      ignoredColumns: [],
      errors: [
        `Could not find token columns. Expected something like "input tokens"/"output tokens" or "n_context_tokens_total"/"n_generated_tokens_total". Found: ${headers.join(", ")}`,
      ],
      warnings,
    };
  }
  if (modelIdx === -1) {
    warnings.push(
      'No model column found — every row is treated as one model. Add a "model" column for a per-model breakdown.'
    );
  }

  const mappedIndices = new Set(
    [dateIdx, modelIdx, inputIdx, outputIdx, requestsIdx].filter((i) => i >= 0)
  );
  const ignoredColumns = headers.filter((_, i) => !mappedIndices.has(i));

  for (let i = 1; i < lines.length; i += 1) {
    const cells = splitCsvLine(lines[i]);
    if (cells.length < headers.length - 1) continue; // ragged trailing line

    const inputTokens = inputIdx >= 0 ? Number(cells[inputIdx]) : 0;
    const outputTokens = outputIdx >= 0 ? Number(cells[outputIdx]) : 0;

    if (!Number.isFinite(inputTokens) && !Number.isFinite(outputTokens)) {
      errors.push(`Row ${i + 1}: token values are not numeric.`);
      continue;
    }

    const requestsRaw = requestsIdx >= 0 ? Number(cells[requestsIdx]) : 1;

    rows.push({
      date: dateIdx >= 0 ? cells[dateIdx].slice(0, 10) : null,
      model: modelIdx >= 0 ? cells[modelIdx] : "unknown",
      inputTokens: Number.isFinite(inputTokens) ? Math.max(inputTokens, 0) : 0,
      outputTokens: Number.isFinite(outputTokens) ? Math.max(outputTokens, 0) : 0,
      requests: Number.isFinite(requestsRaw) && requestsRaw > 0 ? requestsRaw : 1,
    });
  }

  if (rows.length === 0 && errors.length === 0) {
    errors.push("No usable rows found.");
  }
  if (errors.length > 5) {
    const shown = errors.slice(0, 5);
    shown.push(`…and ${errors.length - 5} more malformed rows were skipped.`);
    return { rows, ignoredColumns, errors: shown, warnings };
  }

  return { rows, ignoredColumns, errors, warnings };
}

/**
 * Matches a usage-export model string to our pricing database. Exports use
 * dated snapshot ids ("gpt-4o-2024-08-06"), so an exact match is rare and a
 * prefix match is the norm.
 */
export function matchModel(name: string): ModelPricing | null {
  const raw = name.trim().toLowerCase();
  if (!raw || raw === "unknown") return null;

  const exact = MODEL_PRICING.find((m) => m.model.toLowerCase() === raw);
  if (exact) return exact;

  const byKey = findModelByKey(raw);
  if (byKey) return byKey;

  // Longest matching prefix wins, so "gpt-4o-mini-2024" prefers gpt-4o-mini
  // over gpt-4o.
  const candidates = MODEL_PRICING.filter(
    (m) => raw.startsWith(m.model.toLowerCase()) || raw.includes(m.model.toLowerCase())
  ).sort((a, b) => b.model.length - a.model.length);

  return candidates[0] ?? null;
}

export interface ModelSpend {
  model: string;
  pricing: ModelPricing | null;
  inputTokens: number;
  outputTokens: number;
  requests: number;
  costUsd: number;
  /** Share of total spend, 0-100. */
  sharePercentage: number;
}

export interface DailySpend {
  date: string;
  costUsd: number;
  requests: number;
}

export interface SavingOpportunity {
  id: string;
  title: string;
  rationale: string;
  monthlySavingUsd: number;
}

export interface InvoiceAnalysis {
  totalCostUsd: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalRequests: number;
  costPerRequestUsd: number;
  /** Input tokens per output token — high values mean caching will pay off. */
  inputOutputRatio: number;
  byModel: ModelSpend[];
  daily: DailySpend[];
  unmatchedModels: string[];
  opportunities: SavingOpportunity[];
  /** Days covered by the export, used to project a monthly figure. */
  daysCovered: number;
  projectedMonthlyUsd: number;
  warnings: string[];
}

function costOf(pricing: ModelPricing | null, inputTokens: number, outputTokens: number): number {
  if (!pricing) return 0;
  return (
    (inputTokens * pricing.inputPricePerMillionTokens +
      outputTokens * pricing.outputPricePerMillionTokens) /
    1_000_000
  );
}

export function analyseUsage(rows: UsageRow[]): InvoiceAnalysis {
  const warnings: string[] = [];

  const modelBuckets = new Map<string, { input: number; output: number; requests: number }>();
  const dayBuckets = new Map<string, { cost: number; requests: number }>();

  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalRequests = 0;
  let totalCostUsd = 0;

  for (const row of rows) {
    const bucket = modelBuckets.get(row.model) ?? { input: 0, output: 0, requests: 0 };
    bucket.input += row.inputTokens;
    bucket.output += row.outputTokens;
    bucket.requests += row.requests;
    modelBuckets.set(row.model, bucket);

    totalInputTokens += row.inputTokens;
    totalOutputTokens += row.outputTokens;
    totalRequests += row.requests;

    const pricing = matchModel(row.model);
    const rowCost = costOf(pricing, row.inputTokens, row.outputTokens);
    totalCostUsd += rowCost;

    if (row.date) {
      const day = dayBuckets.get(row.date) ?? { cost: 0, requests: 0 };
      day.cost += rowCost;
      day.requests += row.requests;
      dayBuckets.set(row.date, day);
    }
  }

  const unmatchedModels: string[] = [];
  const byModel: ModelSpend[] = [...modelBuckets.entries()]
    .map(([model, bucket]) => {
      const pricing = matchModel(model);
      if (!pricing && model !== "unknown") unmatchedModels.push(model);
      const costUsd = costOf(pricing, bucket.input, bucket.output);
      return {
        model,
        pricing,
        inputTokens: bucket.input,
        outputTokens: bucket.output,
        requests: bucket.requests,
        costUsd,
        sharePercentage: 0,
      };
    })
    .sort((a, b) => b.costUsd - a.costUsd);

  for (const entry of byModel) {
    entry.sharePercentage = totalCostUsd > 0 ? (entry.costUsd / totalCostUsd) * 100 : 0;
  }

  const daily: DailySpend[] = [...dayBuckets.entries()]
    .map(([date, v]) => ({ date, costUsd: v.cost, requests: v.requests }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const daysCovered = daily.length || 1;
  // Project to a 30-day month from the observed daily average.
  const projectedMonthlyUsd = daily.length > 0 ? (totalCostUsd / daysCovered) * 30 : totalCostUsd;

  if (unmatchedModels.length > 0) {
    warnings.push(
      `${unmatchedModels.length} model name${unmatchedModels.length === 1 ? "" : "s"} could not be matched to our pricing database and contributed $0 to the totals: ${unmatchedModels.slice(0, 4).join(", ")}${unmatchedModels.length > 4 ? "…" : ""}. Real spend is higher than shown.`
    );
  }
  if (daily.length === 0) {
    warnings.push(
      "No date column was found, so the monthly projection assumes this export already covers one month."
    );
  }

  const inputOutputRatio = totalOutputTokens > 0 ? totalInputTokens / totalOutputTokens : Infinity;

  return {
    totalCostUsd,
    totalInputTokens,
    totalOutputTokens,
    totalRequests,
    costPerRequestUsd: totalRequests > 0 ? totalCostUsd / totalRequests : 0,
    inputOutputRatio,
    byModel,
    daily,
    unmatchedModels,
    opportunities: findOpportunities(byModel, projectedMonthlyUsd, inputOutputRatio),
    daysCovered,
    projectedMonthlyUsd,
    warnings,
  };
}

/**
 * Concrete, quantified savings — each one recomputes the bill with a single
 * assumption changed, so the number attached to a suggestion is never
 * invented. Mirrors the approach in lib/planner/recommendations.ts.
 */
function findOpportunities(
  byModel: ModelSpend[],
  projectedMonthlyUsd: number,
  inputOutputRatio: number
): SavingOpportunity[] {
  const opportunities: SavingOpportunity[] = [];
  const MIN_SAVING = 1;

  // 1. Prompt caching, where a large input share suggests a reusable prefix.
  const cacheable = byModel.filter(
    (m) => m.pricing?.cachedInputPricePerMillionTokens !== undefined
  );
  if (cacheable.length > 0 && inputOutputRatio > 3) {
    // Assume a conservative 70% hit rate on the input half of the bill.
    const ASSUMED_HIT_RATE = 0.7;
    let saving = 0;
    for (const m of cacheable) {
      const p = m.pricing!;
      const inputCost = (m.inputTokens * p.inputPricePerMillionTokens) / 1_000_000;
      const cachedCost =
        (m.inputTokens * p.cachedInputPricePerMillionTokens!) / 1_000_000;
      saving += (inputCost - cachedCost) * ASSUMED_HIT_RATE;
    }
    if (saving > MIN_SAVING) {
      opportunities.push({
        id: "prompt-caching",
        title: "Turn on prompt caching",
        rationale: `Your input-to-output ratio is ${inputOutputRatio.toFixed(1)}:1, so most of your bill is prompt tokens. At a 70% cache hit rate on the models that support it, this is what you would stop paying. Requires a stable prompt prefix.`,
        monthlySavingUsd: saving,
      });
    }
  }

  // 2. Batch API for whatever share of traffic can tolerate latency.
  const batchable = byModel.filter((m) => m.pricing?.batchDiscount);
  if (batchable.length > 0) {
    const ASSUMED_BATCHABLE = 0.3;
    const saving = batchable.reduce(
      (sum, m) => sum + m.costUsd * (m.pricing!.batchDiscount ?? 0) * ASSUMED_BATCHABLE,
      0
    );
    if (saving > MIN_SAVING) {
      opportunities.push({
        id: "batch-api",
        title: "Move async work to the batch API",
        rationale:
          "Assuming 30% of your traffic (evals, backfills, digests, enrichment) can tolerate asynchronous processing at roughly 50% off. Adjust the share to match your workload.",
        monthlySavingUsd: saving,
      });
    }
  }

  // 3. Routing the biggest spender down a tier.
  const top = byModel[0];
  if (top?.pricing && top.sharePercentage > 40) {
    const cheaper = MODEL_PRICING.filter(
      (m) =>
        m.verified &&
        m.tier !== "frontier" &&
        blendedPricePerMillion(m) < blendedPricePerMillion(top.pricing!)
    ).sort((a, b) => blendedPricePerMillion(b) - blendedPricePerMillion(a))[0];

    if (cheaper) {
      // Assume half the traffic on the top model is routine enough to route down.
      const ROUTABLE = 0.5;
      const currentCost = costOf(top.pricing, top.inputTokens, top.outputTokens);
      const routedCost = costOf(cheaper, top.inputTokens * ROUTABLE, top.outputTokens * ROUTABLE);
      const keptCost = costOf(
        top.pricing,
        top.inputTokens * (1 - ROUTABLE),
        top.outputTokens * (1 - ROUTABLE)
      );
      const saving = currentCost - (routedCost + keptCost);

      if (saving > MIN_SAVING) {
        opportunities.push({
          id: "model-routing",
          title: `Route simpler requests to ${cheaper.displayName}`,
          rationale: `${top.pricing.displayName} is ${top.sharePercentage.toFixed(0)}% of your spend. Sending half its traffic to ${cheaper.displayName} would save this much — verify quality on your hardest cases first.`,
          monthlySavingUsd: saving,
        });
      }
    }
  }

  // 4. Output-heavy workloads: capping max_tokens.
  if (inputOutputRatio < 1 && projectedMonthlyUsd > 50) {
    opportunities.push({
      id: "cap-output",
      title: "Cap max_tokens on generation-heavy calls",
      rationale:
        "You generate more tokens than you send, and output costs 3-5× input. Capping max_tokens and asking for terser responses is the fastest lever available on this shape of workload.",
      monthlySavingUsd: projectedMonthlyUsd * 0.15,
    });
  }

  return opportunities.sort((a, b) => b.monthlySavingUsd - a.monthlySavingUsd);
}

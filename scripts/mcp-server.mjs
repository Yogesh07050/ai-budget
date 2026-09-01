#!/usr/bin/env node
/**
 * AI Budget MCP server.
 *
 * Exposes the pricing database and the cost calculators as MCP tools, so an
 * agent in Claude Code, Claude Desktop, or Cursor can answer "what would this
 * cost on Sonnet?" without leaving the editor.
 *
 * Deliberately dependency-free: it speaks the JSON-RPC 2.0 / stdio transport
 * directly over newline-delimited JSON, so it runs with plain `node` and adds
 * nothing to the website's bundle.
 *
 * Register it with:
 *   claude mcp add ai-budget -- node /path/to/scripts/mcp-server.mjs
 */

import { createInterface } from "node:readline";

const PRICING_URL = process.env.AIBUDGET_PRICING_URL ?? "https://www.aibudget.in/api/pricing";
const PROTOCOL_VERSION = "2024-11-05";

let pricingCache = null;

async function loadPricing() {
  if (pricingCache) return pricingCache;
  const response = await fetch(PRICING_URL, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`Failed to fetch pricing (HTTP ${response.status}) from ${PRICING_URL}`);
  }
  pricingCache = await response.json();
  return pricingCache;
}

function findModel(models, query) {
  const q = String(query).toLowerCase();
  return (
    models.find((m) => `${m.provider}:${m.model}`.toLowerCase() === q) ??
    models.find((m) => m.model.toLowerCase() === q) ??
    models.find((m) => m.displayName.toLowerCase() === q) ??
    models.find((m) => m.displayName.toLowerCase().includes(q)) ??
    models.find((m) => m.model.toLowerCase().includes(q))
  );
}

const TOOLS = [
  {
    name: "list_models",
    description:
      "List every LLM in the AI Budget pricing database with input/output/cached rates, context window, tier, and whether the rate is source-verified.",
    inputSchema: {
      type: "object",
      properties: {
        provider: { type: "string", description: "Filter by provider, e.g. 'anthropic'." },
        tier: { type: "string", enum: ["frontier", "balanced", "economy"] },
        verifiedOnly: { type: "boolean", description: "Only source-verified rates." },
      },
    },
  },
  {
    name: "estimate_llm_cost",
    description:
      "Estimate the cost of an LLM workload: monthly total, per request, and per 1K requests.",
    inputSchema: {
      type: "object",
      properties: {
        model: { type: "string", description: "Model name or 'provider:model' key." },
        inputTokens: { type: "number", description: "Input tokens per request." },
        outputTokens: { type: "number", description: "Output tokens per request." },
        requests: { type: "number", description: "Requests per month." },
      },
      required: ["model", "inputTokens", "outputTokens", "requests"],
    },
  },
  {
    name: "estimate_agent_cost",
    description:
      "Estimate a multi-step agent's cost, accounting for context re-sent on every step (which grows quadratically with step count).",
    inputSchema: {
      type: "object",
      properties: {
        model: { type: "string" },
        systemPromptTokens: { type: "number" },
        outputTokensPerStep: { type: "number" },
        toolResultTokens: { type: "number" },
        stepsPerRun: { type: "number" },
        runsPerMonth: { type: "number" },
        cacheHitRate: { type: "number", description: "0–1. Defaults to 0." },
      },
      required: ["model", "systemPromptTokens", "outputTokensPerStep", "stepsPerRun", "runsPerMonth"],
    },
  },
  {
    name: "compare_models",
    description: "Compare the monthly cost of a workload across several models, cheapest first.",
    inputSchema: {
      type: "object",
      properties: {
        models: { type: "array", items: { type: "string" }, description: "Omit to compare all." },
        inputTokens: { type: "number" },
        outputTokens: { type: "number" },
        requests: { type: "number" },
      },
      required: ["inputTokens", "outputTokens", "requests"],
    },
  },
];

function costPerRequest(model, inputTokens, outputTokens) {
  return (
    (inputTokens * model.inputPricePerMillionTokens +
      outputTokens * model.outputPricePerMillionTokens) /
    1_000_000
  );
}

async function callTool(name, args = {}) {
  const pricing = await loadPricing();
  const models = pricing.models;

  if (name === "list_models") {
    const filtered = models.filter((m) => {
      if (args.provider && m.provider !== args.provider) return false;
      if (args.tier && m.tier !== args.tier) return false;
      if (args.verifiedOnly && !m.verified) return false;
      return true;
    });

    const lines = filtered.map(
      (m) =>
        `${m.providerName} — ${m.displayName} (${m.provider}:${m.model})\n` +
        `  input $${m.inputPricePerMillionTokens}/M · output $${m.outputPricePerMillionTokens}/M` +
        (m.cachedInputPricePerMillionTokens !== undefined
          ? ` · cached $${m.cachedInputPricePerMillionTokens}/M`
          : "") +
        `\n  context ${m.contextWindowTokens.toLocaleString()} · ${m.tier}` +
        `${m.verified ? "" : " · UNVERIFIED RATE"}`
    );

    return `${filtered.length} models:\n\n${lines.join("\n\n")}`;
  }

  if (name === "estimate_llm_cost") {
    const model = findModel(models, args.model);
    if (!model) return `No model matching "${args.model}". Use list_models to see options.`;

    const perRequest = costPerRequest(model, args.inputTokens, args.outputTokens);
    const monthly = perRequest * args.requests;

    return [
      `${model.displayName} (${model.providerName})${model.verified ? "" : " — UNVERIFIED RATE"}`,
      ``,
      `Monthly cost:      $${monthly.toFixed(2)}`,
      `Per request:       $${perRequest.toFixed(6)}`,
      `Per 1K requests:   $${(perRequest * 1000).toFixed(4)}`,
      ``,
      `Based on ${args.inputTokens.toLocaleString()} input + ${args.outputTokens.toLocaleString()} output tokens × ${args.requests.toLocaleString()} requests/month`,
      `Rates: $${model.inputPricePerMillionTokens}/M input, $${model.outputPricePerMillionTokens}/M output (recorded ${model.lastUpdated})`,
    ].join("\n");
  }

  if (name === "estimate_agent_cost") {
    const model = findModel(models, args.model);
    if (!model) return `No model matching "${args.model}".`;

    const steps = Math.max(Math.floor(args.stepsPerRun), 1);
    const cacheHitRate = Math.min(Math.max(args.cacheHitRate ?? 0, 0), 1);
    const toolResultTokens = args.toolResultTokens ?? 0;

    const inputPrice = model.inputPricePerMillionTokens / 1_000_000;
    const outputPrice = model.outputPricePerMillionTokens / 1_000_000;
    const cachedPrice =
      (model.cachedInputPricePerMillionTokens ?? model.inputPricePerMillionTokens) / 1_000_000;

    let conversation = args.systemPromptTokens;
    let cost = 0;
    let totalInput = 0;

    for (let step = 0; step < steps; step += 1) {
      totalInput += conversation;
      const cached = conversation * cacheHitRate;
      const fresh = conversation - cached;
      cost += cached * cachedPrice + fresh * inputPrice + args.outputTokensPerStep * outputPrice;
      conversation += args.outputTokensPerStep + toolResultTokens;
    }

    const naive =
      steps * (args.systemPromptTokens * inputPrice + args.outputTokensPerStep * outputPrice);

    return [
      `${model.displayName} — ${steps}-step agent`,
      ``,
      `Cost per run:      $${cost.toFixed(4)}`,
      `Monthly cost:      $${(cost * args.runsPerMonth).toFixed(2)}`,
      `Input tokens/run:  ${Math.round(totalInput).toLocaleString()}`,
      ``,
      `A flat "steps × one call" estimate would have said $${naive.toFixed(4)}/run —`,
      `this agent actually costs ${(cost / Math.max(naive, 1e-9)).toFixed(1)}× that, because every`,
      `step re-sends the whole conversation.`,
    ].join("\n");
  }

  if (name === "compare_models") {
    const candidates = args.models?.length
      ? args.models.map((m) => findModel(models, m)).filter(Boolean)
      : models;

    const rows = candidates
      .map((m) => ({
        model: m,
        monthly: costPerRequest(m, args.inputTokens, args.outputTokens) * args.requests,
      }))
      .sort((a, b) => a.monthly - b.monthly);

    const lines = rows.map(
      (r, i) =>
        `${String(i + 1).padStart(2)}. $${r.monthly.toFixed(2).padStart(12)}  ${r.model.displayName}` +
        ` (${r.model.providerName})${r.model.verified ? "" : " *unverified"}`
    );

    return [
      `Monthly cost for ${args.inputTokens.toLocaleString()} in / ${args.outputTokens.toLocaleString()} out × ${args.requests.toLocaleString()} requests:`,
      ``,
      ...lines,
    ].join("\n");
  }

  throw new Error(`Unknown tool: ${name}`);
}

function send(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

async function handle(request) {
  const { id, method, params } = request;

  // Notifications have no id and expect no response.
  const respond = (result) => {
    if (id !== undefined && id !== null) send({ jsonrpc: "2.0", id, result });
  };

  switch (method) {
    case "initialize":
      respond({
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: "ai-budget", version: "1.0.0" },
      });
      return;

    case "tools/list":
      respond({ tools: TOOLS });
      return;

    case "tools/call": {
      try {
        const text = await callTool(params?.name, params?.arguments ?? {});
        respond({ content: [{ type: "text", text }] });
      } catch (error) {
        respond({
          content: [{ type: "text", text: `Error: ${error.message}` }],
          isError: true,
        });
      }
      return;
    }

    case "ping":
      respond({});
      return;

    default:
      if (id !== undefined && id !== null) {
        send({
          jsonrpc: "2.0",
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        });
      }
  }
}

const rl = createInterface({ input: process.stdin });

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let request;
  try {
    request = JSON.parse(trimmed);
  } catch {
    return; // Ignore malformed frames rather than tearing down the session.
  }

  handle(request).catch((error) => {
    if (request.id !== undefined && request.id !== null) {
      send({
        jsonrpc: "2.0",
        id: request.id,
        error: { code: -32603, message: String(error?.message ?? error) },
      });
    }
  });
});

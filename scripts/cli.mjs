#!/usr/bin/env node
/**
 * AI Budget CLI — estimate LLM costs from a terminal or a CI job.
 *
 * Reads the same public pricing endpoint the website and MCP server use, so
 * there is exactly one source of truth.
 *
 *   node scripts/cli.mjs models
 *   node scripts/cli.mjs cost --model gpt-4o-mini --in 1000 --out 500 --requests 100000
 *   node scripts/cli.mjs compare --in 2000 --out 500 --requests 200000
 *   node scripts/cli.mjs agent --model claude-sonnet-5 --system 2000 --steps 12 --runs 5000
 *
 * Exits non-zero when `--max-monthly` is exceeded, so it can gate a build:
 *   node scripts/cli.mjs cost --model gpt-4o --in 4000 --out 800 \
 *     --requests 500000 --max-monthly 5000
 */

const PRICING_URL = process.env.AIBUDGET_PRICING_URL ?? "https://www.aibudget.in/api/pricing";

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) {
        args[key] = true;
      } else {
        args[key] = Number.isNaN(Number(next)) ? next : Number(next);
        i += 1;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

async function loadPricing() {
  const response = await fetch(PRICING_URL, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`Could not fetch pricing (HTTP ${response.status}) from ${PRICING_URL}`);
  }
  return response.json();
}

function findModel(models, query) {
  const q = String(query).toLowerCase();
  return (
    models.find((m) => `${m.provider}:${m.model}`.toLowerCase() === q) ??
    models.find((m) => m.model.toLowerCase() === q) ??
    models.find((m) => m.displayName.toLowerCase() === q) ??
    models.find((m) => m.model.toLowerCase().includes(q)) ??
    models.find((m) => m.displayName.toLowerCase().includes(q))
  );
}

const usd = (n) => `$${n.toFixed(n < 1 ? 6 : 2)}`;

function costPerRequest(model, inputTokens, outputTokens) {
  return (
    (inputTokens * model.inputPricePerMillionTokens +
      outputTokens * model.outputPricePerMillionTokens) /
    1_000_000
  );
}

function printHelp() {
  console.log(`
ai-budget — estimate LLM costs from the command line

Commands
  models                      List every model with its rates
  cost                        Cost for one model and workload
  compare                     Rank every model for one workload
  agent                       Multi-step agent cost (accounts for context growth)

Options
  --model <name>              Model name or provider:model key
  --in <tokens>               Input tokens per request
  --out <tokens>              Output tokens per request
  --requests <n>              Requests per month
  --system <tokens>           Agent: system prompt size
  --steps <n>                 Agent: steps per run
  --runs <n>                  Agent: runs per month
  --tool-result <tokens>      Agent: tokens returned per tool call
  --cache <0-1>               Agent: prompt cache hit rate
  --max-monthly <usd>         Exit 1 if the monthly estimate exceeds this
  --json                      Machine-readable output

Pricing source: ${PRICING_URL}
`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];

  if (!command || command === "help" || args.help) {
    printHelp();
    return 0;
  }

  const pricing = await loadPricing();
  const models = pricing.models;

  if (command === "models") {
    if (args.json) {
      console.log(JSON.stringify(models, null, 2));
      return 0;
    }
    for (const m of models) {
      console.log(
        `${m.displayName.padEnd(28)} ${`${m.provider}:${m.model}`.padEnd(38)} ` +
          `in ${String(m.inputPricePerMillionTokens).padStart(6)}/M  ` +
          `out ${String(m.outputPricePerMillionTokens).padStart(6)}/M` +
          `${m.verified ? "" : "  (unverified)"}`
      );
    }
    return 0;
  }

  if (command === "cost") {
    const model = findModel(models, args.model);
    if (!model) {
      console.error(`No model matching "${args.model}". Try: ai-budget models`);
      return 2;
    }

    const perRequest = costPerRequest(model, args.in ?? 0, args.out ?? 0);
    const monthly = perRequest * (args.requests ?? 0);

    if (args.json) {
      console.log(
        JSON.stringify(
          { model: `${model.provider}:${model.model}`, perRequest, monthly, verified: model.verified },
          null,
          2
        )
      );
    } else {
      console.log(`${model.displayName} (${model.providerName})${model.verified ? "" : " — unverified rate"}`);
      console.log(`  Monthly:      ${usd(monthly)}`);
      console.log(`  Per request:  ${usd(perRequest)}`);
      console.log(`  Per 1K:       ${usd(perRequest * 1000)}`);
    }

    if (typeof args["max-monthly"] === "number" && monthly > args["max-monthly"]) {
      console.error(
        `\nFAIL: ${usd(monthly)}/month exceeds the ${usd(args["max-monthly"])} budget.`
      );
      return 1;
    }
    return 0;
  }

  if (command === "compare") {
    const rows = models
      .map((m) => ({ m, monthly: costPerRequest(m, args.in ?? 0, args.out ?? 0) * (args.requests ?? 0) }))
      .sort((a, b) => a.monthly - b.monthly);

    if (args.json) {
      console.log(
        JSON.stringify(
          rows.map((r) => ({ model: `${r.m.provider}:${r.m.model}`, monthly: r.monthly })),
          null,
          2
        )
      );
      return 0;
    }

    rows.forEach((r, i) => {
      console.log(
        `${String(i + 1).padStart(3)}. ${usd(r.monthly).padStart(14)}  ${r.m.displayName}` +
          ` (${r.m.providerName})${r.m.verified ? "" : " *"}`
      );
    });
    return 0;
  }

  if (command === "agent") {
    const model = findModel(models, args.model);
    if (!model) {
      console.error(`No model matching "${args.model}".`);
      return 2;
    }

    const steps = Math.max(Math.floor(args.steps ?? 10), 1);
    const cacheHitRate = Math.min(Math.max(args.cache ?? 0, 0), 1);
    const outPerStep = args.out ?? 400;
    const toolResult = args["tool-result"] ?? 0;

    const inputPrice = model.inputPricePerMillionTokens / 1_000_000;
    const outputPrice = model.outputPricePerMillionTokens / 1_000_000;
    const cachedPrice =
      (model.cachedInputPricePerMillionTokens ?? model.inputPricePerMillionTokens) / 1_000_000;

    let conversation = args.system ?? 1000;
    let cost = 0;

    for (let step = 0; step < steps; step += 1) {
      const cached = conversation * cacheHitRate;
      const fresh = conversation - cached;
      cost += cached * cachedPrice + fresh * inputPrice + outPerStep * outputPrice;
      conversation += outPerStep + toolResult;
    }

    const monthly = cost * (args.runs ?? 0);

    if (args.json) {
      console.log(JSON.stringify({ perRun: cost, monthly, steps }, null, 2));
    } else {
      console.log(`${model.displayName} — ${steps}-step agent`);
      console.log(`  Per run:   ${usd(cost)}`);
      console.log(`  Monthly:   ${usd(monthly)}`);
    }

    if (typeof args["max-monthly"] === "number" && monthly > args["max-monthly"]) {
      console.error(`\nFAIL: ${usd(monthly)}/month exceeds the ${usd(args["max-monthly"])} budget.`);
      return 1;
    }
    return 0;
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  return 2;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(`Error: ${error.message}`);
    process.exit(2);
  });

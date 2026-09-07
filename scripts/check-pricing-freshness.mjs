#!/usr/bin/env node
/**
 * Pricing freshness auditor.
 *
 * Reads lib/pricing/models.ts and reports what needs human attention:
 * unverified rates, entries that have gone stale, and any source URL that no
 * longer resolves. It deliberately does NOT rewrite prices — scraping a
 * pricing page and trusting the result is exactly how wrong numbers get
 * published. It tells a person what to go and check.
 *
 *   node scripts/check-pricing-freshness.mjs
 *   node scripts/check-pricing-freshness.mjs --max-age-days 30 --check-urls
 *
 * Exits non-zero when anything is stale, so it can run on a schedule and
 * open an issue.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function parseArgs(argv) {
  const args = { maxAgeDays: 45, checkUrls: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--max-age-days") args.maxAgeDays = Number(argv[++i]);
    if (argv[i] === "--check-urls") args.checkUrls = true;
  }
  return args;
}

/**
 * Extracts entries from the pricing source without importing TypeScript.
 * Brittle by nature, so it fails loudly if it finds nothing rather than
 * silently reporting "all clear".
 */
function readEntries() {
  const src = readFileSync(join(root, "lib/pricing/models.ts"), "utf8");
  const entries = [];

  // Split on object boundaries at the array's indentation level.
  const blocks = src.split(/\n  \{\n/).slice(1);

  for (const block of blocks) {
    const body = block.split(/\n  \},?/)[0];
    const get = (key) => {
      const m = body.match(new RegExp(`${key}:\\s*"([^"]*)"`));
      return m ? m[1] : null;
    };
    const model = get("model");
    if (!model) continue;

    entries.push({
      model,
      displayName: get("displayName") ?? model,
      provider: get("providerName") ?? get("provider") ?? "unknown",
      lastUpdated: get("lastUpdated"),
      source: get("source"),
      verified: /verified:\s*true/.test(body),
    });
  }

  return entries;
}

function daysSince(dateStr) {
  if (!dateStr) return Infinity;
  const then = new Date(`${dateStr}T00:00:00Z`).getTime();
  if (Number.isNaN(then)) return Infinity;
  return Math.floor((Date.now() - then) / 86_400_000);
}

async function checkUrl(url) {
  try {
    const res = await fetch(url, { method: "HEAD", redirect: "follow" });
    // Some pricing pages reject HEAD; a 405 is not a broken link.
    return res.ok || res.status === 405;
  } catch {
    return false;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const entries = readEntries();

  if (entries.length === 0) {
    console.error("Parsed zero pricing entries — the source format has probably changed.");
    return 2;
  }

  const unverified = entries.filter((e) => !e.verified);
  const stale = entries.filter((e) => e.verified && daysSince(e.lastUpdated) > args.maxAgeDays);

  console.log(`Pricing entries: ${entries.length}`);
  console.log(`  verified:   ${entries.length - unverified.length}`);
  console.log(`  unverified: ${unverified.length}`);
  console.log(`  stale (>${args.maxAgeDays}d): ${stale.length}\n`);

  if (stale.length > 0) {
    console.log("STALE — re-check these against the provider's page:");
    for (const e of stale) {
      console.log(`  ${e.displayName} (${e.provider}) — ${daysSince(e.lastUpdated)}d old`);
      console.log(`    ${e.source}`);
    }
    console.log("");
  }

  if (unverified.length > 0) {
    console.log("UNVERIFIED — never quoted as authoritative, but worth confirming:");
    for (const e of unverified) {
      console.log(`  ${e.displayName} (${e.provider}) — ${e.source}`);
    }
    console.log("");
  }

  let brokenCount = 0;
  if (args.checkUrls) {
    console.log("Checking source URLs…");
    const urls = [...new Set(entries.map((e) => e.source).filter(Boolean))];
    const results = await Promise.all(urls.map(async (u) => [u, await checkUrl(u)]));
    const broken = results.filter(([, ok]) => !ok).map(([u]) => u);
    brokenCount = broken.length;

    if (broken.length > 0) {
      console.log("\nBROKEN source URLs:");
      for (const u of broken) console.log(`  ${u}`);
    } else {
      console.log(`  all ${urls.length} source URLs resolve`);
    }
    console.log("");
  }

  const needsAttention = stale.length + brokenCount;
  if (needsAttention > 0) {
    console.log(`${needsAttention} item(s) need attention.`);
    return 1;
  }

  console.log("Nothing stale. Unverified entries are labelled in the UI and are not an error.");
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(`Error: ${error.message}`);
    process.exit(2);
  });

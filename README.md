# AI Budget

**Plan the cost of your AI application before you build it.**

AI Budget is an AI engineering budget planner: a guided, multi-step planner that estimates the
monthly cost of an AI application (LLM, RAG, embeddings, infrastructure), plus a set of free
standalone calculators that share the same underlying engine. No signup, no backend — every
calculation runs in the browser.

Live at [aibudget.in](https://www.aibudget.in).

## Features

- **AI Budget Planner** (`/planner`) — three steps (Application → Usage → Budget) to a monthly
  cost estimate with a low/expected/high range, a cost breakdown, transparent assumptions, and
  rule-based optimization suggestions. A running total is visible from step one, and model, RAG,
  infrastructure, and optimization are collapsible "refine" panels on the result rather than
  mandatory steps — most people accept the defaults, so they shouldn't stand between the user and
  their number.
- **22 standalone calculators** (`/tools`) across five categories — Cost & Budget, Tokens &
  Models, RAG & Embeddings, Infrastructure, and ML Metrics. All share the same calculation
  engine as the planner (`lib/calculations/`, `lib/planner/`) — no formula is implemented twice.
- **Real tokenization** (`/tools/tokenizer-playground`) — actual BPE tokenizers
  (`o200k_base`, `cl100k_base`) run in the browser via `gpt-tokenizer`, lazily loaded so no
  vocabulary ships in the initial bundle. Claude/Gemini/Llama are clearly labelled as calibrated
  estimates, since those tokenizers aren't publicly available client-side.
- **Multi-currency display** — USD by default (how providers actually bill), with INR, EUR, and
  GBP available from the header. Preference persists per visitor; conversion happens at the last
  moment from a single rate table in `lib/pricing/currency.ts`.
- **Shareable results** — every calculator serialises its state to readable query parameters, so
  a calculation is a URL you can paste into Slack or a PR (`lib/share.ts`). Shared links carry a
  generated Open Graph card showing the headline number (`app/og/route.tsx`).
- **Invoice analyzer** (`/tools/invoice-analyzer`) — paste a provider usage export and get spend
  by model, a daily trend, cost per request, and quantified savings. Parsing is client-side; a
  billing export never leaves the browser.
- **Export** — results copy out as a Markdown table or CSV, and print cleanly to PDF.
- **Programmatic SEO pages** — generated from the pricing database: one landing page per model
  (`/models/[slug]`), one per model pair (`/compare/a-vs-b`), one per provider
  (`/providers/[slug]`), one per vector-DB pair (`/compare/vector-db/a-vs-b`), and a
  "cheapest model for X" ranking per task type (`/cheapest-model-for/[slug]`). Each task carries
  its own request shape, because ranking models without one is meaningless — a model with cheap
  input and costly output wins summarization and loses content generation.
- **Comparison tray** — collect models from the pricing table, a model page, or a ranking, then
  compare them all at once on `/compare`. Capped at six, matching the chart palette's six
  colourblind-safe slots.
- **Responsive tables** — `DataTable` renders a real `<table>` on desktop and a stack of labelled
  cards below `sm`, so a phone never has to horizontally scroll a pricing grid. Every data table
  on the site uses it; the only remaining `overflow-x-auto` are a code block, the breakdown
  chart's narrow table view, and `DataTable`'s own desktop wrapper.
- **Calculators inside the guides** — `InlineCalculator` drops a working tool into the paragraph
  that explains it, so a reader can try the idea where they meet it.
- **Reference sections** — `/pricing` (sortable database of every model), `/models` and
  `/providers` (hubs, plus a page per model and per provider), `/templates` (pre-filled
  scenarios), `/glossary`, `/search`, `/changelog`, `/about`, and `/methodology` — which sets out
  every formula and sourcing rule in prose, so the reasoning is legible to a reader or an AI
  assistant without running a calculator.
- **SEO foundation** — unique title/description/canonical on every page, canonicals that ignore
  calculator-state and UTM parameters so share links never fragment indexing, and JSON-LD for
  Organization, WebSite, BreadcrumbList, SoftwareApplication, FAQPage, and Article. Breadcrumb
  schema is emitted by the `Breadcrumbs` component itself, so the markup and the visible trail
  are generated from one array and cannot drift.
- **Public pricing API** (`/api/pricing`) — statically generated, CORS-open JSON of every rate,
  consumed by the CLI and MCP server below.
- **Machine-readable surfaces** — `/llms.txt` and `/llms-full.txt` give AI assistants a plain-text
  index and the full pricing corpus, so answers about model pricing can cite this site.
- **Embeddable widgets** (`/widgets`) — an iframe drops a working calculator into someone else's
  blog or docs. `/embed/*` is the only route that permits framing; see `headers()` in
  `next.config.ts`.
- **Price-change RSS** (`/feed.xml`) — the one mechanism that brings a visitor back, given there
  are no accounts and no email list.
- **Analytics** — off by default. Set `NEXT_PUBLIC_ANALYTICS_PROVIDER` to `plausible` or `umami`
  to enable; both are cookieless, and the CSP widens by exactly the configured host. Only
  anonymous event names and slugs are ever sent — never user input, costs, or share URLs.
- **10 educational guides** (`/learn`) explaining the math and product concepts.
- **Sourced pricing with a verification state** — 35 LLMs across 11 providers, each carrying a
  `source` URL, a `lastUpdated` date, and a `verified` flag. 22 were read off the provider's own
  pricing page; the rest are badged unverified everywhere they appear and excluded from "cheapest
  model" rankings and planner recommendations. See "Updating model pricing" below.
- All calculators run entirely client-side — no backend, no data collection.
- SEO: per-page metadata, sitemap, robots.txt, JSON-LD structured data, short-URL redirects for
  high-intent search terms (see `next.config.ts`).

## Beyond the website

- **MCP server** (`scripts/mcp-server.mjs`) — exposes the pricing database and cost calculators
  as MCP tools so an agent in Claude Code, Claude Desktop, or Cursor can answer "what would this
  cost on Sonnet?" without leaving the editor. Dependency-free; speaks JSON-RPC over stdio.

  ```bash
  claude mcp add ai-budget -- node /path/to/scripts/mcp-server.mjs
  ```

- **CLI** (`scripts/cli.mjs`) — cost estimates from a terminal or a CI job. Exits non-zero when
  `--max-monthly` is exceeded, so it can gate a build against a cost regression.

  ```bash
  node scripts/cli.mjs models
  node scripts/cli.mjs cost --model gpt-4o-mini --in 1000 --out 500 --requests 100000
  node scripts/cli.mjs compare --in 2000 --out 500 --requests 200000
  node scripts/cli.mjs agent --model claude-sonnet-5 --system 2000 --steps 12 --runs 5000
  ```

  Both read `/api/pricing`, so there is exactly one source of truth. Point them at a local build
  with `AIBUDGET_PRICING_URL=http://localhost:3000/api/pricing`.

- **Cost regression CI** (`.github/workflows/ai-cost-check.yml`) — fails a PR when a projected
  monthly spend exceeds its budget, using the CLI's non-zero exit. Copy it into your own repo and
  point the steps at your numbers; no install or API key needed.

- **Pricing freshness auditor** (`scripts/check-pricing-freshness.mjs`) — reports which rates are
  stale or unverified and whether every source URL still resolves. It deliberately does not
  rewrite prices: scraping a pricing page and trusting the result is how wrong numbers get
  published. Run it on a schedule and have it open an issue.

  ```bash
  node scripts/check-pricing-freshness.mjs --max-age-days 30 --check-urls
  ```

## Architecture

```
app/                      Routes (App Router) — pages import calculators/content, own metadata
  planner/                The planner page (renders the client PlannerWizard)
  tools/                  Tools index + one route per calculator
  learn/                  One route per article
components/
  ui/                     Design system primitives (Button, Card, NumberInput, ResultGrid, ...)
  layout/                 Navbar, Footer, ThemeToggle, Container, Breadcrumbs
  tools/                  Tool/article page composition (headers, FAQ, related links)
  tools/calculators/      Client components holding each standalone calculator's UI state
  planner/                PlannerWizard, step nav, and one component per wizard step
  marketing/              Homepage-only presentational components
  seo/                    JSON-LD helper
lib/
  calculations/           Pure calculation functions — one file per tool, fully unit tested
  planner/                Shared planner engine: defaults.ts (app types, presets), calculations.ts
                          (wraps lib/calculations for the low/expected/high budget), 
                          recommendations.ts (rule-based optimization), types.ts
  pricing/                Single source of truth for pricing: models.ts (LLM + embedding rates,
                          each with a source URL, lastUpdated date, and verified flag),
                          infrastructure.ts (vector DBs, GPUs, audio, image, rerank),
                          currency.ts (display currencies + conversion), providers.ts
  seo/                    Metadata builder, structured data generators, site config
  validation/             Input validation (numbers, CSV parsing)
  utils/                  Formatting (currency, compact numbers, bytes, duration), cn helper
  tokenizer.ts            Real BPE tokenization — lazy-loaded encodings, schema token counting
  share.ts                Encode/decode calculator state as readable query parameters
  tools.ts                Tool registry (metadata, category lookups)
  analytics.ts            Privacy-conscious analytics stub (disabled by default)
components/
  ui/charts/              Dependency-free SVG charts (breakdown, rank bars, line) using a
                          CVD-validated categorical palette defined in app/globals.css
  providers/              CurrencyProvider — display-currency context
  pricing/                Pricing table and the embedded per-model / comparison cost panels
content/learn/            Article registry (metadata only — article bodies live in app/learn/*)
content/glossary.ts       Glossary terms
content/templates.ts      Pre-filled cost scenarios
content/changelog.ts      Product and pricing changelog
scripts/                  mcp-server.mjs, cli.mjs (see "Beyond the website")
tests/                    Vitest unit tests for lib/calculations and lib/planner
```

Calculation logic is intentionally kept out of JSX. The Planner, the AI Project Cost Calculator,
and the LLM/Embedding calculators all call the same pure functions in `lib/calculations/` —
`lib/planner/calculations.ts` is a thin wrapper that adds the low/expected/high range on top,
it does not reimplement the math.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The most valuable contribution is a corrected price —
`node scripts/check-pricing-freshness.mjs --check-urls` lists what currently needs checking.
Licensed under [MIT](LICENSE).

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Purpose | Default |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Base URL for canonical links, sitemap, and Open Graph tags | `https://www.aibudget.in` (set to `http://localhost:3000` for local dev) |
| `NEXT_PUBLIC_ANALYTICS_ENABLED` | Enables the anonymous analytics event stub | `false` |

## Testing

```bash
npm run test   # vitest — unit tests for every calculation function and the planner engine
npm run lint   # eslint
npm run build  # production build + TypeScript check
```

## Deployment

AI Budget has no backend, database, or auth — it deploys as a static/serverless Next.js app.
Push to a Git repository and import it on [Vercel](https://vercel.com/new), setting
`NEXT_PUBLIC_SITE_URL=https://www.aibudget.in` (or your domain) in the project's environment
variables. Leaving it unset or blank falls back to the production domain baked into
`lib/seo/config.ts`.

## Updating model pricing

All LLM and embedding pricing lives in `lib/pricing/models.ts`; vector DB, GPU, audio, image, and
rerank pricing lives in `lib/pricing/infrastructure.ts`. Never scatter pricing numbers into
components. Each entry carries `source` (the provider's official pricing page), `lastUpdated`,
and `verified`. To update:

1. Check the model's rate against `source`.
2. Update `inputPricePerMillionTokens` / `outputPricePerMillionTokens` (or
   `pricePerMillionTokens` for embeddings) and bump `lastUpdated`.
3. Set `verified: true` **only** if you actually opened `source` and read the number off the
   page. Otherwise leave it `false`.
4. If a number can't be verified against an official source, don't guess — leave the previous
   verified value and flag it for review rather than fabricating a new one.
5. Add a `pricing` entry to `content/changelog.ts` so the change is visible to visitors.

### The `verified` flag

This is the honesty mechanism, and it is load-bearing:

- `verified: true` — read off the provider's own page on `lastUpdated`. Safe to quote.
- `verified: false` — from public documentation but not re-checked. Rendered with an
  "unverified" badge everywhere it appears, and **excluded** from `cheapestModels()` and from
  the planner's `compare-cheaper-model` recommendation, so a community-reported number can never
  become a headline claim or drive a switch recommendation.

Pricing is always displayed alongside `PRICING_DISCLAIMER` (or `UNVERIFIED_DISCLAIMER`) from the
same file, so there's no need to add a disclaimer per page.

Note that `cachedInputPricePerMillionTokens` and `batchDiscount` on verified entries are derived
from each provider's documented multipliers (`CACHE_READ_MULTIPLIER`), not transcribed per model.

### Updating exchange rates

`lib/pricing/currency.ts` holds the display currencies and their `rateFromUsd` values. These are
market mid-rates, not provider prices, so they drift faster than model pricing — refresh them
periodically along with `EXCHANGE_RATE_LAST_UPDATED`. USD is the base unit throughout the
calculation engine; conversion happens only at display time.

## Adding a new calculator

1. Add a pure calculation function (and its types) under `lib/calculations/<name>.ts`.
2. Write unit tests in `tests/<name>.test.ts`, including edge cases (zero/negative inputs,
   divide-by-zero, empty input).
3. Add a `ToolMeta` entry to `lib/tools.ts`.
4. Build a client calculator component in `components/tools/calculators/<Name>Calculator.tsx`
   using the existing `NumberInput` / `SelectInput` / `SliderInput` / `ResultGrid` / `InfoBox`
   primitives, plus the charts in `components/ui/charts/` where a number needs context. Format
   computed costs with `useCurrency().format` so they follow the visitor's display currency;
   `formatUSD` is only for quoting a provider's own raw rate. Add a `ShareButton` with
   `decodeShareState` / `syncUrl` so the result is a URL.
5. Add `app/tools/<slug>/page.tsx` following the pattern in the existing tool pages: metadata via
   `buildMetadata`, `ToolPageHeader`, the calculator, an explanation section with a
   `FormulaBlock`, `FAQSection`, and `ToolPageAside` (related tools/guides + a Planner link).
6. The new tool automatically appears in `/tools`, the homepage's popular-tools list (if added to
   `POPULAR_TOOL_SLUGS` in `app/page.tsx`), and `sitemap.ts`.

## Updating planner defaults

Application types, their default usage presets, and RAG defaults live in
`lib/planner/defaults.ts` (`APPLICATION_TYPES`, `USAGE_PRESETS`). Infrastructure's low/high
uncertainty band (`INFRA_LOW_MULTIPLIER` / `INFRA_HIGH_MULTIPLIER`) is also defined there. Add a
new application type by adding an entry to `APPLICATION_TYPES` and `USAGE_PRESETS`, and to the
`AppType` union in `lib/calculations/project-cost.ts`.

Rule-based optimization suggestions live in `lib/planner/recommendations.ts` — each rule
recomputes the budget via `calculatePlannerBudget` with one assumption changed, so a suggestion's
"potential saving" is never an arbitrary invented number.

## Adding a new article

1. Add an `ArticleMeta` entry to `content/learn/index.ts`.
2. Create `app/learn/<slug>/page.tsx` wrapping its content in `<ArticleLayout article={article}>`,
   following the structure of an existing article (intro, `h2` sections, a `FormulaBlock` where
   relevant, and internal links to related tools/guides/the planner).
3. The article automatically appears in `/learn`, the homepage preview, and `sitemap.ts`.

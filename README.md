# AI Budget

**Plan the cost of your AI application before you build it.**

AI Budget is an AI engineering budget planner: a guided, multi-step planner that estimates the
monthly cost of an AI application (LLM, RAG, embeddings, infrastructure), plus a set of free
standalone calculators that share the same underlying engine. No signup, no backend — every
calculation runs in the browser.

Live at [aibudget.in](https://www.aibudget.in).

## Features

- **AI Budget Planner** (`/planner`) — a 6–7 step guided flow (Application → Usage → Model →
  RAG → Infrastructure → Budget → Optimization) that produces a monthly cost estimate with a
  low/expected/high range, a cost breakdown, transparent assumptions, and rule-based
  optimization suggestions.
- **9 standalone calculators** (`/tools`) — Token, LLM Cost, Embedding Cost, RAG Chunk, Context
  Window, Confusion Matrix, Regression Metrics, AI Project Cost, and Model Comparison. All share
  the same calculation engine as the planner (`lib/calculations/`, `lib/planner/`) — no formula
  is implemented twice.
- **10 educational guides** (`/learn`) explaining the math and product concepts behind every
  calculator.
- **Real, sourced pricing** — every model's rate is checked against the provider's own pricing
  page (`source` field on each entry), never fabricated. See "Updating model pricing" below.
- **INR-first display** — provider pricing is in USD (how OpenAI/Anthropic/Google actually bill);
  computed costs are converted to and shown in ₹ via a single exchange-rate constant.
- All calculators run entirely client-side — no backend, no data collection.
- SEO: per-page metadata, sitemap, robots.txt, JSON-LD structured data, short-URL redirects for
  high-intent search terms (see `next.config.ts`).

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
                          each with a source URL and lastUpdated date), providers.ts, exchange.ts
                          (USD→INR rate)
  seo/                    Metadata builder, structured data generators, site config
  validation/             Input validation (numbers, CSV parsing)
  utils/                  Formatting (INR/USD currency, compact numbers), className helper
  tools.ts                Tool registry (metadata, category lookups)
  analytics.ts            Privacy-conscious analytics stub (disabled by default)
content/learn/            Article registry (metadata only — article bodies live in app/learn/*)
tests/                    Vitest unit tests for lib/calculations and lib/planner
```

Calculation logic is intentionally kept out of JSX. The Planner, the AI Project Cost Calculator,
and the LLM/Embedding calculators all call the same pure functions in `lib/calculations/` —
`lib/planner/calculations.ts` is a thin wrapper that adds the low/expected/high range on top,
it does not reimplement the math.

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

All LLM and embedding pricing lives in `lib/pricing/models.ts` — never scatter pricing numbers
into components. Each entry carries `source` (the provider's official pricing page) and
`lastUpdated`. To update:

1. Check the model's rate against `source`.
2. Update `inputPricePerMillionTokens` / `outputPricePerMillionTokens` (or
   `pricePerMillionTokens` for embeddings) and bump `lastUpdated`.
3. If a number can't be verified against an official source, don't guess — leave the previous
   verified value and flag it for review rather than fabricating a new one.

Pricing is always displayed alongside the `PRICING_DISCLAIMER` constant from the same file, so
there's no need to add a disclaimer per page.

### Updating the USD→INR exchange rate

`lib/pricing/exchange.ts` holds `USD_TO_INR_RATE` — a market rate, not a provider price, so it
should be refreshed periodically (it will drift faster than model pricing). Update the constant,
`EXCHANGE_RATE_SOURCE`, and `EXCHANGE_RATE_LAST_UPDATED`.

## Adding a new calculator

1. Add a pure calculation function (and its types) under `lib/calculations/<name>.ts`.
2. Write unit tests in `tests/<name>.test.ts`, including edge cases (zero/negative inputs,
   divide-by-zero, empty input).
3. Add a `ToolMeta` entry to `lib/tools.ts`.
4. Build a client calculator component in `components/tools/calculators/<Name>Calculator.tsx`
   using the existing `NumberInput` / `SelectInput` / `ResultGrid` / `InfoBox` primitives. Use
   `formatINR` for computed costs and `formatUSD` only for showing a provider's raw quoted rate.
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

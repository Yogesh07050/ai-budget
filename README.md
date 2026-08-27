# AIKit

AIKit is a free, no-signup **AI Engineering Toolkit** — fast, client-side calculators for LLM
token estimation, API cost, embedding cost, RAG chunking, context window usage, and classic ML
classification/regression metrics.

## Features

- 8 calculators across LLM, RAG, and ML tools (see `/tools`)
- 6 educational guides explaining the math behind each calculator (see `/learn`)
- All calculations run entirely client-side — no backend, no data collection
- Light/dark theme, fully responsive, accessible forms
- Centralized, clearly-labeled example/demo pricing (never presented as live/current)
- SEO: per-page metadata, sitemap, robots.txt, JSON-LD structured data

## Architecture

```
app/                    Routes (App Router) — pages import calculators/content, own metadata
components/
  ui/                   Design system primitives (Button, Card, NumberInput, ResultGrid, ...)
  layout/               Navbar, Footer, ThemeToggle, Container, Breadcrumbs
  tools/                Tool/article page composition (headers, FAQ, related links)
  tools/calculators/    Client components holding each calculator's interactive state
  seo/                  JSON-LD helper
lib/
  calculations/         Pure calculation functions — one file per tool, fully unit tested
  pricing/              Single source of truth for example/demo model & embedding pricing
  seo/                  Metadata builder, structured data generators, site config
  validation/           Input validation (numbers, CSV parsing)
  utils/                Formatting, className helper
  tools.ts              Tool registry (metadata, category lookups)
  analytics.ts           Privacy-conscious analytics stub (disabled by default)
content/learn/          Article registry (metadata only — article bodies live in app/learn/*)
tests/                  Vitest unit tests for lib/calculations
```

Calculation logic is intentionally kept out of JSX — every calculator page renders a client
component that calls a pure function from `lib/calculations/`, so the math can be tested and
reused independently of the UI.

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
| `NEXT_PUBLIC_SITE_URL` | Base URL for canonical links, sitemap, and Open Graph tags | `http://localhost:3000` |
| `NEXT_PUBLIC_ANALYTICS_ENABLED` | Enables the anonymous analytics event stub | `false` |

## Testing

```bash
npm run test   # vitest — unit tests for every calculation function
npm run lint   # eslint
npm run build  # production build + TypeScript check
```

## Deployment

AIKit has no backend, database, or auth — it deploys as a static/serverless Next.js app.
Push to a Git repository and import it on [Vercel](https://vercel.com/new), setting
`NEXT_PUBLIC_SITE_URL` to your production domain.

## Adding a new calculator

1. Add a pure calculation function (and its types) under `lib/calculations/<name>.ts`.
2. Write unit tests in `tests/<name>.test.ts`, including edge cases (zero/negative inputs,
   divide-by-zero, empty input).
3. Add a `ToolMeta` entry to `lib/tools.ts`.
4. Build a client calculator component in `components/tools/calculators/<Name>Calculator.tsx`
   using the existing `NumberInput` / `SelectInput` / `ResultGrid` / `InfoBox` primitives.
5. Add `app/tools/<slug>/page.tsx` following the pattern in the existing tool pages: metadata via
   `buildMetadata`, `ToolPageHeader`, the calculator, an explanation section with a
   `FormulaBlock`, `FAQSection`, and `RelatedLinks`.
6. The new tool automatically appears in `/tools`, the homepage, and `sitemap.ts`.

## Updating model pricing

All pricing lives in `lib/pricing/models.ts` — never scatter pricing numbers into components.
Edit the relevant entry in `MODEL_PRICING` or `EMBEDDING_MODEL_PRICING` and bump its
`lastUpdated` field. Pricing is always displayed alongside the `PRICING_DISCLAIMER` constant
from the same file, so there's no need to add a disclaimer per-page.

## Adding a new article

1. Add an `ArticleMeta` entry to `content/learn/index.ts`.
2. Create `app/learn/<slug>/page.tsx` wrapping its content in `<ArticleLayout article={article}>`,
   following the structure of an existing article (intro, `h2` sections, a `FormulaBlock` where
   relevant, and internal links to related tools/guides).
3. The article automatically appears in `/learn`, the homepage preview, and `sitemap.ts`.

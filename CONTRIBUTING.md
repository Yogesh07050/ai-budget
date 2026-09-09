# Contributing to AI Budget

The most valuable contribution to this project is **a corrected price**. Provider
pricing moves constantly, and a stale number here is worse than no number.

## Fixing or verifying a price

All model pricing lives in [`lib/pricing/models.ts`](lib/pricing/models.ts).
Infrastructure, GPU, audio, image, and rerank pricing lives in
[`lib/pricing/infrastructure.ts`](lib/pricing/infrastructure.ts). Never put a
price anywhere else — components read from these files only.

Every entry carries three fields that matter:

| Field | Meaning |
|---|---|
| `source` | The provider's own pricing page. Not a blog post, not a comparison site. |
| `lastUpdated` | The date someone actually read the number off that page. |
| `verified` | `true` **only** if you opened `source` and read the number yourself. |

### The `verified` flag is load-bearing

`verified: false` entries are badged in the UI and excluded from
`cheapestModels()` and from the planner's switch-model recommendation. That
exclusion is deliberate: an unverified number must never drive someone's
decision about what to build on.

So:

- **Do** set `verified: true` when you have opened the provider's page and read
  the figure.
- **Do not** set it because a number "looks right", came from another comparison
  site, or matches what you remember.
- If a rate cannot be confirmed, leave the previous value and flag it in `notes`
  rather than guessing. A stale-but-labelled number beats a fresh invented one.

### Steps

1. Open the model's `source` URL.
2. Update `inputPricePerMillionTokens` / `outputPricePerMillionTokens` (or
   `pricePerMillionTokens` for embeddings) and any cached/batch rates.
3. Set `lastUpdated` to today and `verified` appropriately.
4. Add a `pricing` entry to [`content/changelog.ts`](content/changelog.ts) so
   visitors can see what moved and when. This is also what the RSS feed carries.
5. Run `npm test` and `npm run build`.

To see what currently needs attention:

```bash
node scripts/check-pricing-freshness.mjs --check-urls
```

It reports stale and unverified entries and dead source URLs. It deliberately
does not rewrite prices — scraping a pricing page and trusting the parse is
exactly how wrong numbers get published.

## Adding a calculator

1. Write a pure function in `lib/calculations/<name>.ts`. No JSX, no React.
2. Unit-test it in `tests/<name>.test.ts`, including the edge cases: zero,
   negative, divide-by-zero, empty input. Every existing calculator does.
3. Register it in `lib/tools.ts`.
4. Build the client component in `components/tools/calculators/`, using the
   existing primitives (`NumberInput`, `SliderInput`, `ResultGrid`, `DataTable`,
   `InfoBox`, the charts in `components/ui/charts/`).
5. Format money with `useCurrency().format`, never a hardcoded currency.
6. Add a `ShareButton` so the result is a URL.
7. Add `app/tools/<slug>/page.tsx` following an existing tool page: metadata via
   `buildMetadata`, `ToolPageHeader`, the calculator, a `FormulaBlock` showing
   the maths, `FAQSection`, and `ToolPageAside`.

Show your formula. Every tool here explains how it got its number; a calculator
that just emits a figure is not in keeping with the rest of the site.

## House style

- **Estimates are labelled as estimates.** Warnings that state a real caveat are
  a feature, not clutter.
- **Comments explain _why_**, not what. The code says what.
- **No new runtime dependencies** without a good reason. The site ships one
  (`gpt-tokenizer`) and everything else is hand-rolled, including the charts.
- Charts use the validated categorical palette in `app/globals.css`. Assign
  series slots in order; never cycle or generate a hue. Six is the cap.
- Tables use `DataTable` so they read on a phone.

## Before opening a PR

```bash
npm test          # unit tests
npx tsc --noEmit  # types
npx eslint .      # lint
npm run build     # 348 static pages should build clean
```

All four must pass. CI runs the cost-regression check in
`.github/workflows/ai-cost-check.yml` as well.

## Reporting a wrong number

Open an issue with the model, the figure the site shows, the figure the
provider's page shows, and a link to that page. That is enough — no reproduction
steps needed.

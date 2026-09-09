<!--
Thanks for contributing. Delete any section that doesn't apply.
-->

## What this changes

<!-- One or two sentences. -->

## If this touches pricing

- [ ] I opened the provider's own pricing page and read the figure myself
- [ ] `source` points at that page (not a blog post or comparison site)
- [ ] `lastUpdated` is the date I checked
- [ ] `verified` is `true` **only** if I read it off the page; otherwise `false`
- [ ] I added a `pricing` entry to `content/changelog.ts`

An unverified rate is excluded from cheapest-model rankings and from the
planner's recommendations on purpose. Please don't mark something verified to
get around that.

## Checks

- [ ] `npm test`
- [ ] `npx tsc --noEmit`
- [ ] `npx eslint .`
- [ ] `npm run build`

## If this adds a calculator

- [ ] Pure function in `lib/calculations/`, with unit tests covering zero,
      negative, and divide-by-zero inputs
- [ ] Formula shown on the page in a `FormulaBlock`
- [ ] Money formatted with `useCurrency().format`
- [ ] Result is shareable via `ShareButton`

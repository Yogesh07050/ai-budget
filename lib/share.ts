/**
 * Shareable calculator state.
 *
 * Every calculation should be a URL. A developer who works out that their
 * RAG bot costs $4,200/month needs to paste that conclusion into Slack or a
 * PR — and with no accounts and no backend, links are the only distribution
 * this product has.
 *
 * State is encoded as readable query parameters rather than an opaque blob,
 * so a shared link can be inspected, hand-edited, and understood before
 * anyone clicks it.
 */

export type ShareableValue = string | number | boolean;
export type ShareableState = Record<string, ShareableValue>;

/**
 * Serialises only the values that differ from their defaults, keeping URLs
 * short and making it obvious what the sender actually changed.
 */
export function encodeShareState(state: ShareableState, defaults: ShareableState): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(state)) {
    if (value === undefined || value === null) continue;
    if (defaults[key] !== undefined && String(defaults[key]) === String(value)) continue;
    params.set(key, String(value));
  }

  return params.toString();
}

/**
 * Reads state back from a query string, falling back to the default for any
 * key that is absent or malformed. Values are coerced to match the type of
 * the corresponding default, so a hand-edited URL can never inject a string
 * where the calculator expects a number.
 */
export function decodeShareState<T extends ShareableState>(
  search: string,
  defaults: T
): T {
  const params = new URLSearchParams(search);
  const result = { ...defaults };

  for (const key of Object.keys(defaults)) {
    const raw = params.get(key);
    if (raw === null) continue;

    const defaultValue = defaults[key];

    if (typeof defaultValue === "number") {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        (result as ShareableState)[key] = parsed;
      }
    } else if (typeof defaultValue === "boolean") {
      (result as ShareableState)[key] = raw === "true" || raw === "1";
    } else {
      // Cap length so a crafted link can't push megabytes of text into state.
      (result as ShareableState)[key] = raw.slice(0, 2000);
    }
  }

  return result;
}

/** Absolute URL for the current page plus the encoded state. */
export function buildShareUrl(state: ShareableState, defaults: ShareableState): string {
  if (typeof window === "undefined") return "";
  const query = encodeShareState(state, defaults);
  const { origin, pathname } = window.location;
  return query ? `${origin}${pathname}?${query}` : `${origin}${pathname}`;
}

/** Replaces the URL without adding a history entry, so Back still leaves the page. */
export function syncUrl(state: ShareableState, defaults: ShareableState): void {
  if (typeof window === "undefined") return;
  const query = encodeShareState(state, defaults);
  const next = query
    ? `${window.location.pathname}?${query}`
    : window.location.pathname;
  window.history.replaceState(null, "", next);
}

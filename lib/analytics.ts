/**
 * Privacy-conscious analytics.
 *
 * Supports Plausible and Umami — both cookieless, both fine without a
 * consent banner in most jurisdictions, both consistent with this site's
 * "nothing leaves your browser" positioning.
 *
 * Only anonymous, pre-defined event names and identifiers are ever sent.
 * Never the text a user typed into a calculator, never a computed cost,
 * never a share URL (which encodes their inputs). If you add an event,
 * keep its payload to values from a fixed vocabulary.
 *
 * Disabled entirely unless NEXT_PUBLIC_ANALYTICS_PROVIDER is set, so a
 * default deployment tracks nothing at all.
 */

export type AnalyticsEvent =
  | "tool_view"
  | "tool_calculation"
  | "tool_copy_result"
  | "tool_share_link"
  | "tool_export"
  | "currency_changed"
  | "template_opened"
  | "palette_opened"
  | "planner_step"
  | "planner_completed";

export interface AnalyticsPayload {
  /** Tool slug, template slug, step id, currency code — never free text. */
  tool?: string;
  [key: string]: string | number | undefined;
}

type Provider = "plausible" | "umami" | "";

const provider = (process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER ?? "") as Provider;

export const analyticsEnabled = provider === "plausible" || provider === "umami";

declare global {
  interface Window {
    plausible?: (event: string, options?: { props?: Record<string, unknown> }) => void;
    umami?: { track: (event: string, data?: Record<string, unknown>) => void };
  }
}

function send(event: AnalyticsEvent, payload: AnalyticsPayload = {}) {
  if (!analyticsEnabled) return;
  if (typeof window === "undefined") return;

  try {
    if (provider === "plausible") {
      window.plausible?.(event, { props: payload });
    } else if (provider === "umami") {
      window.umami?.track(event, payload);
    }
  } catch {
    // Analytics must never break the page. A blocked script, an ad blocker,
    // or a failed network call is not the user's problem.
  }

  if (process.env.NODE_ENV !== "production") {
    console.debug("[analytics]", event, payload);
  }
}

export function trackToolView(tool: string) {
  send("tool_view", { tool });
}

export function trackToolCalculation(tool: string) {
  send("tool_calculation", { tool });
}

export function trackCopyResult(tool: string) {
  send("tool_copy_result", { tool });
}

/** Fired when someone copies a share link — the growth loop's key metric. */
export function trackShareLink(tool: string) {
  send("tool_share_link", { tool });
}

export function trackExport(tool: string, format: "markdown" | "csv" | "print") {
  send("tool_export", { tool, format });
}

export function trackCurrencyChanged(currency: string) {
  send("currency_changed", { currency });
}

export function trackTemplateOpened(template: string) {
  send("template_opened", { template });
}

export function trackPaletteOpened() {
  send("palette_opened");
}

/** Which planner step people reach — exposes exactly where the wizard loses them. */
export function trackPlannerStep(step: string) {
  send("planner_step", { step });
}

export function trackPlannerCompleted() {
  send("planner_completed");
}

/**
 * Minimal, privacy-conscious analytics stub.
 *
 * Only fires anonymous, structured events — never raw text a user typed
 * into a calculator. Disabled unless NEXT_PUBLIC_ANALYTICS_ENABLED=true,
 * so there is no tracking at all until an operator opts in and wires up
 * a real provider in `send`.
 */
export type AnalyticsEvent = "tool_view" | "tool_calculation" | "tool_copy_result";

export interface AnalyticsPayload {
  tool: string;
}

const enabled = process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";

function send(event: AnalyticsEvent, payload: AnalyticsPayload) {
  if (!enabled) return;
  if (typeof window === "undefined") return;

  // Wire up a real analytics provider here. Only ever pass anonymous,
  // pre-defined event names and tool identifiers — never user input.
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

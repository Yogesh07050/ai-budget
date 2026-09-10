/**
 * Minimal, privacy-conscious analytics stub.
 *
 * Only fires anonymous, structured events — never raw text a user typed
 * into a calculator. Disabled unless NEXT_PUBLIC_ANALYTICS_ENABLED=true,
 * so there is no tracking at all until an operator opts in and wires up
 * a real provider in `send`.
 */
export type AnalyticsEvent =
  | "tool_view"
  | "tool_calculation"
  | "tool_copy_result"
  | "planner_started"
  | "planner_step_completed"
  | "planner_completed"
  | "model_selected"
  | "optimization_viewed";

export interface AnalyticsPayload {
  /** Tool or feature slug, e.g. "token-calculator" or "planner". */
  tool: string;
  /** Predefined planner step id ("usage", "model", ...) — never user text. */
  step?: string;
  /** `provider:model` identifier drawn from the pricing config — never user text. */
  model?: string;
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

export function trackPlannerStarted() {
  send("planner_started", { tool: "planner" });
}

/** `step` must be one of the predefined planner step ids. */
export function trackPlannerStepCompleted(step: string) {
  send("planner_step_completed", { tool: "planner", step });
}

export function trackPlannerCompleted() {
  send("planner_completed", { tool: "planner" });
}

/** `model` must be a `provider:model` pair from the pricing config. */
export function trackModelSelected(model: string) {
  send("model_selected", { tool: "planner", model });
}

export function trackOptimizationViewed() {
  send("optimization_viewed", { tool: "planner" });
}

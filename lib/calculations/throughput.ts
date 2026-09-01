/**
 * Rate limits, capacity, and perceived latency.
 *
 * Cost is only half of an AI budget — the other half is whether your
 * provider tier can physically serve your traffic, and whether the response
 * feels fast enough. Both are operational questions no cost calculator
 * answers, and both bite after launch rather than before.
 */

export interface RateLimitInput {
  /** Provider tier limit: tokens per minute. */
  tokensPerMinuteLimit: number;
  /** Provider tier limit: requests per minute. */
  requestsPerMinuteLimit: number;
  inputTokensPerRequest: number;
  outputTokensPerRequest: number;
  /** Peak concurrent users at the busiest minute. */
  peakConcurrentUsers: number;
  /** Requests one active user issues per minute at peak. */
  requestsPerUserPerMinute: number;
}

export interface RateLimitResult {
  peakRequestsPerMinute: number;
  peakTokensPerMinute: number;
  tokenUtilisation: number;
  requestUtilisation: number;
  /** Which ceiling you hit first. */
  bindingConstraint: "tokens" | "requests" | "none";
  maxSupportedUsers: number;
  headroomPercentage: number;
  warnings: string[];
}

export function calculateRateLimits(input: RateLimitInput): RateLimitResult {
  const warnings: string[] = [];

  const tokensPerRequest =
    Math.max(input.inputTokensPerRequest, 0) + Math.max(input.outputTokensPerRequest, 0);

  const peakRequestsPerMinute =
    Math.max(input.peakConcurrentUsers, 0) * Math.max(input.requestsPerUserPerMinute, 0);
  const peakTokensPerMinute = peakRequestsPerMinute * tokensPerRequest;

  const tokenUtilisation =
    input.tokensPerMinuteLimit > 0 ? (peakTokensPerMinute / input.tokensPerMinuteLimit) * 100 : 0;
  const requestUtilisation =
    input.requestsPerMinuteLimit > 0
      ? (peakRequestsPerMinute / input.requestsPerMinuteLimit) * 100
      : 0;

  let bindingConstraint: RateLimitResult["bindingConstraint"] = "none";
  if (tokenUtilisation >= requestUtilisation && tokenUtilisation > 0) bindingConstraint = "tokens";
  else if (requestUtilisation > 0) bindingConstraint = "requests";

  // How many concurrent users each ceiling allows; the lower one governs.
  const usersByTokens =
    tokensPerRequest > 0 && input.requestsPerUserPerMinute > 0
      ? input.tokensPerMinuteLimit / (tokensPerRequest * input.requestsPerUserPerMinute)
      : Infinity;
  const usersByRequests =
    input.requestsPerUserPerMinute > 0
      ? input.requestsPerMinuteLimit / input.requestsPerUserPerMinute
      : Infinity;
  const maxSupportedUsers = Math.floor(Math.min(usersByTokens, usersByRequests));

  const worstUtilisation = Math.max(tokenUtilisation, requestUtilisation);

  if (worstUtilisation > 100) {
    warnings.push(
      `You are over the limit at peak — requests will return 429s. You need a higher tier, request queueing, or traffic spread across providers.`
    );
  } else if (worstUtilisation > 80) {
    warnings.push(
      "Above 80% utilisation, normal traffic variance will push you into rate limiting. Plan the next tier now rather than during an incident."
    );
  }
  if (input.outputTokensPerRequest > input.inputTokensPerRequest) {
    warnings.push(
      "Output-heavy requests consume the token-per-minute budget fastest, since generation is slower than prefill. Capping max_tokens is the quickest relief valve."
    );
  }

  return {
    peakRequestsPerMinute,
    peakTokensPerMinute,
    tokenUtilisation,
    requestUtilisation,
    bindingConstraint,
    maxSupportedUsers: Number.isFinite(maxSupportedUsers) ? maxSupportedUsers : 0,
    headroomPercentage: Math.max(0, 100 - worstUtilisation),
    warnings,
  };
}

export interface LatencyInput {
  /** Time to first token, in milliseconds. */
  ttftMs: number;
  /** Sustained generation rate, output tokens per second. */
  tokensPerSecond: number;
  outputTokens: number;
  /** Optional retrieval/tool step before generation starts. */
  retrievalMs?: number;
}

export interface LatencyResult {
  timeToFirstTokenSeconds: number;
  generationSeconds: number;
  totalSeconds: number;
  /** Words per second, as a reader experiences it (~0.75 words/token). */
  perceivedWordsPerSecond: number;
  feelsLike: "instant" | "fast" | "acceptable" | "slow" | "painful";
  warnings: string[];
}

const WORDS_PER_TOKEN = 0.75;

export function calculateLatency(input: LatencyInput): LatencyResult {
  const warnings: string[] = [];

  const retrieval = Math.max(input.retrievalMs ?? 0, 0) / 1000;
  const timeToFirstTokenSeconds = Math.max(input.ttftMs, 0) / 1000 + retrieval;
  const generationSeconds =
    input.tokensPerSecond > 0 ? Math.max(input.outputTokens, 0) / input.tokensPerSecond : 0;
  const totalSeconds = timeToFirstTokenSeconds + generationSeconds;

  let feelsLike: LatencyResult["feelsLike"];
  if (timeToFirstTokenSeconds < 0.3) feelsLike = "instant";
  else if (timeToFirstTokenSeconds < 1) feelsLike = "fast";
  else if (timeToFirstTokenSeconds < 2.5) feelsLike = "acceptable";
  else if (timeToFirstTokenSeconds < 5) feelsLike = "slow";
  else feelsLike = "painful";

  if (timeToFirstTokenSeconds > 1) {
    warnings.push(
      "Time to first token is what users perceive as responsiveness — with streaming, total generation time matters far less. Optimise TTFT first."
    );
  }
  if (input.tokensPerSecond > 0 && input.tokensPerSecond * WORDS_PER_TOKEN < 5) {
    warnings.push(
      "Below roughly 7 tokens/sec the text generates slower than a person reads, so streaming stops hiding the latency."
    );
  }
  if (retrieval > 0.5) {
    warnings.push(
      "Retrieval is adding over half a second before the model even starts. Caching embeddings or reducing top-k usually pays off faster than changing models."
    );
  }

  return {
    timeToFirstTokenSeconds,
    generationSeconds,
    totalSeconds,
    perceivedWordsPerSecond: input.tokensPerSecond * WORDS_PER_TOKEN,
    feelsLike,
    warnings,
  };
}

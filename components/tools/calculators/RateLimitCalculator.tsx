"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { NumberInput } from "@/components/ui/NumberInput";
import { SliderInput } from "@/components/ui/SliderInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { calculateRateLimits, calculateLatency } from "@/lib/calculations/throughput";
import { formatCompactNumber, formatDuration, formatNumber, formatPercentage } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = {
  tpm: 2_000_000,
  rpm: 10_000,
  input: 1500,
  output: 500,
  users: 500,
  rpu: 2,
  ttft: 600,
  tps: 60,
  retrieval: 200,
};

const FEELS_LIKE_TONE = {
  instant: "success",
  fast: "success",
  acceptable: "info",
  slow: "warning",
  painful: "error",
} as const;

export function RateLimitCalculator() {
  const [tpm, setTpm] = useState(String(DEFAULTS.tpm));
  const [rpm, setRpm] = useState(String(DEFAULTS.rpm));
  const [input, setInput] = useState(String(DEFAULTS.input));
  const [output, setOutput] = useState(String(DEFAULTS.output));
  const [users, setUsers] = useState(DEFAULTS.users);
  const [rpu, setRpu] = useState(String(DEFAULTS.rpu));
  const [ttft, setTtft] = useState(String(DEFAULTS.ttft));
  const [tps, setTps] = useState(String(DEFAULTS.tps));
  const [retrieval, setRetrieval] = useState(String(DEFAULTS.retrieval));

  useEffect(() => {
    trackToolView("rate-limit-calculator");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setTpm(String(d.tpm));
    setRpm(String(d.rpm));
    setInput(String(d.input));
    setOutput(String(d.output));
    setUsers(d.users);
    setRpu(String(d.rpu));
    setTtft(String(d.ttft));
    setTps(String(d.tps));
    setRetrieval(String(d.retrieval));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(
    () => ({
      tpm: Number(tpm) || 0,
      rpm: Number(rpm) || 0,
      input: Number(input) || 0,
      output: Number(output) || 0,
      users,
      rpu: Number(rpu) || 0,
      ttft: Number(ttft) || 0,
      tps: Number(tps) || 0,
      retrieval: Number(retrieval) || 0,
    }),
    [tpm, rpm, input, output, users, rpu, ttft, tps, retrieval]
  );

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const limits = useMemo(
    () =>
      calculateRateLimits({
        tokensPerMinuteLimit: state.tpm,
        requestsPerMinuteLimit: state.rpm,
        inputTokensPerRequest: state.input,
        outputTokensPerRequest: state.output,
        peakConcurrentUsers: state.users,
        requestsPerUserPerMinute: state.rpu,
      }),
    [state]
  );

  const latency = useMemo(
    () =>
      calculateLatency({
        ttftMs: state.ttft,
        tokensPerSecond: state.tps,
        outputTokens: state.output,
        retrievalMs: state.retrieval,
      }),
    [state]
  );

  useEffect(() => {
    trackToolCalculation("rate-limit-calculator");
  }, [limits]);

  const worst = Math.max(limits.tokenUtilisation, limits.requestUtilisation);

  return (
    <Card>
      <div className="space-y-6">
        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Your provider tier limits</h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <NumberInput
              id="rl-tpm"
              label="Tokens per minute (TPM)"
              value={tpm}
              onChange={setTpm}
              min={1}
            />
            <NumberInput
              id="rl-rpm"
              label="Requests per minute (RPM)"
              value={rpm}
              onChange={setRpm}
              min={1}
            />
          </div>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">Your peak traffic</h3>
          <div className="space-y-5">
            <SliderInput
              id="rl-users"
              label="Peak concurrent users"
              value={users}
              onChange={setUsers}
              min={1}
              max={1_000_000}
              logarithmic
              displayValue={formatNumber(users)}
            />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <NumberInput id="rl-rpu" label="Requests / user / min" value={rpu} onChange={setRpu} min={0} />
              <NumberInput id="rl-input" label="Input tokens" value={input} onChange={setInput} min={0} />
              <NumberInput id="rl-output" label="Output tokens" value={output} onChange={setOutput} min={0} />
            </div>
          </div>
        </div>

        <div
          className={`rounded-lg border p-5 ${
            worst > 100
              ? "border-error-border bg-error"
              : worst > 80
                ? "border-warning-border bg-warning"
                : "border-success-border bg-success"
          }`}
        >
          <div
            className={`text-xs font-medium uppercase tracking-wide ${
              worst > 100
                ? "text-error-foreground"
                : worst > 80
                  ? "text-warning-foreground"
                  : "text-success-foreground"
            }`}
          >
            Peak utilisation
          </div>
          <div
            className={`mt-1 text-3xl font-bold tabular-nums ${
              worst > 100
                ? "text-error-foreground"
                : worst > 80
                  ? "text-warning-foreground"
                  : "text-success-foreground"
            }`}
          >
            {formatPercentage(worst)}
          </div>
          <div
            className={`mt-1 text-sm opacity-90 ${
              worst > 100
                ? "text-error-foreground"
                : worst > 80
                  ? "text-warning-foreground"
                  : "text-success-foreground"
            }`}
          >
            {limits.bindingConstraint === "tokens"
              ? "Tokens per minute is your binding constraint."
              : limits.bindingConstraint === "requests"
                ? "Requests per minute is your binding constraint."
                : "No constraint is active at this traffic level."}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat label="Peak requests / min" value={formatNumber(limits.peakRequestsPerMinute)} />
          <Stat label="Peak tokens / min" value={formatCompactNumber(limits.peakTokensPerMinute)} />
          <Stat label="Max users on this tier" value={formatCompactNumber(limits.maxSupportedUsers)} />
        </div>

        {limits.warnings.map((warning) => (
          <InfoBox key={warning} tone={worst > 100 ? "error" : "warning"}>
            {warning}
          </InfoBox>
        ))}

        <hr className="border-border" />

        <div>
          <h3 className="text-base font-semibold text-foreground">Perceived latency</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            With streaming, users judge speed by time to first token — not total generation time.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <NumberInput id="rl-ttft" label="Time to first token (ms)" value={ttft} onChange={setTtft} min={0} />
          <NumberInput id="rl-tps" label="Output tokens / sec" value={tps} onChange={setTps} min={1} />
          <NumberInput
            id="rl-retrieval"
            label="Retrieval time (ms)"
            value={retrieval}
            onChange={setRetrieval}
            min={0}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Stat
            label="First token appears"
            value={formatDuration(latency.timeToFirstTokenSeconds)}
          />
          <Stat label="Full response" value={formatDuration(latency.totalSeconds)} />
          <Stat label="Reads at" value={`${latency.perceivedWordsPerSecond.toFixed(0)} words/sec`} />
        </div>

        <InfoBox tone={FEELS_LIKE_TONE[latency.feelsLike]}>
          This will feel <strong>{latency.feelsLike}</strong> to users.
        </InfoBox>

        {latency.warnings.map((warning) => (
          <InfoBox key={warning} tone="warning">
            {warning}
          </InfoBox>
        ))}

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="rate-limit-calculator" />
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-muted p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold tabular-nums text-foreground">{value}</div>
    </div>
  );
}

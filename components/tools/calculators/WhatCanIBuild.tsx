"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { SliderInput } from "@/components/ui/SliderInput";
import { InfoBox } from "@/components/ui/InfoBox";
import { ShareButton } from "@/components/ui/ShareButton";
import { Badge } from "@/components/ui/Badge";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  WORKLOAD_SHAPES,
  calculateBudgetCapacity,
} from "@/lib/calculations/budget-reverse";
import { formatCompactNumber, formatNumber } from "@/lib/utils/format";
import { decodeShareState, syncUrl } from "@/lib/share";
import { trackToolCalculation, trackToolView } from "@/lib/analytics";

const DEFAULTS = { budget: 500, shape: "chatbot" };

/**
 * The inverse of every other calculator: you supply the one number you
 * definitely know (your budget) and it answers in units you understand.
 */
export function WhatCanIBuild() {
  const { format } = useCurrency();
  const [budget, setBudget] = useState(DEFAULTS.budget);
  const [shapeId, setShapeId] = useState(DEFAULTS.shape);

  useEffect(() => {
    trackToolView("what-can-i-build");
    const d = decodeShareState(window.location.search, DEFAULTS);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from a shared link */
    setBudget(d.budget);
    setShapeId(d.shape);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const state = useMemo(() => ({ budget, shape: shapeId }), [budget, shapeId]);

  useEffect(() => {
    syncUrl(state, DEFAULTS);
  }, [state]);

  const shape = WORKLOAD_SHAPES.find((s) => s.id === shapeId) ?? WORKLOAD_SHAPES[0];
  const result = useMemo(() => calculateBudgetCapacity(budget, shape), [budget, shape]);

  useEffect(() => {
    trackToolCalculation("what-can-i-build");
  }, [result]);

  const verified = result.rows.filter((r) => r.model.verified);
  const headline = verified[0];

  return (
    <Card>
      <div className="space-y-6">
        <SliderInput
          id="budget-amount"
          label="Monthly budget"
          value={budget}
          onChange={setBudget}
          min={10}
          max={100_000}
          logarithmic
          displayValue={format(budget, { maximumFractionDigits: 0 })}
        />

        <div>
          <span className="mb-2 block text-sm font-medium text-foreground">
            What are you building?
          </span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {WORKLOAD_SHAPES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setShapeId(s.id)}
                aria-pressed={s.id === shapeId}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  s.id === shapeId
                    ? "border-accent bg-accent-soft"
                    : "border-border hover:border-accent/40 hover:bg-muted"
                }`}
              >
                <div className="text-sm font-semibold text-foreground">{s.name}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{s.description}</div>
                <div className="mt-1.5 text-xs tabular-nums text-muted-foreground">
                  ~{formatNumber(s.inputTokens)} in / {formatNumber(s.outputTokens)} out
                </div>
              </button>
            ))}
          </div>
        </div>

        {headline && (
          <div className="rounded-lg border border-accent/30 bg-accent-soft p-5">
            <div className="text-xs font-medium uppercase tracking-wide text-accent">
              At {format(budget, { maximumFractionDigits: 0 })}/month you can serve
            </div>
            <div className="mt-1 text-3xl font-bold tabular-nums text-foreground">
              {formatCompactNumber(headline.requestsPerMonth)} {shape.unitLabel}
            </div>
            <div className="mt-1 text-sm text-muted-foreground">
              on {headline.model.displayName} — roughly{" "}
              {formatCompactNumber(headline.usersSupported)} active users at{" "}
              {shape.requestsPerUserPerMonth} {shape.unitLabel} each.
            </div>
          </div>
        )}

        <div>
          <h3 className="mb-3 text-sm font-semibold text-foreground">
            The same budget, across every model
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="py-2 pr-4 font-medium">Model</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    {shape.unitLabel}/mo
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Users</th>
                  <th scope="col" className="py-2 text-right font-medium">Cost / user</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={`${row.model.provider}-${row.model.model}`} className="border-b border-border/60">
                    <th scope="row" className="py-2 pr-4 text-left font-normal">
                      <span className="text-foreground">{row.model.displayName}</span>
                      <span className="block text-xs text-muted-foreground">
                        {row.model.providerName}
                        {!row.model.verified && " · unverified rate"}
                      </span>
                    </th>
                    <td className="py-2 pr-4 text-right tabular-nums text-foreground">
                      {formatCompactNumber(row.requestsPerMonth)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-muted-foreground">
                      {formatCompactNumber(row.usersSupported)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-muted-foreground">
                      {format(row.costPerUserUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            <Badge className="border-warning-border bg-warning text-warning-foreground">
              unverified rate
            </Badge>{" "}
            marks a price we have not re-checked against the provider&apos;s own page.
          </p>
        </div>

        {result.warnings.map((warning) => (
          <InfoBox key={warning} tone="info">
            {warning}
          </InfoBox>
        ))}

        <div className="flex flex-wrap gap-3">
          <ShareButton state={state} defaults={DEFAULTS} tool="what-can-i-build" />
        </div>
      </div>
    </Card>
  );
}

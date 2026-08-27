"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { TextareaInput } from "@/components/ui/TextareaInput";
import { ResultGrid } from "@/components/ui/ResultGrid";
import { CopyButton } from "@/components/ui/CopyButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { WarningBox, InfoBox } from "@/components/ui/InfoBox";
import { parseRegressionCsv } from "@/lib/validation/csv";
import { calculateRegressionMetrics } from "@/lib/calculations/regression";
import { formatMetric, formatNumber } from "@/lib/utils/format";
import { trackToolCalculation, trackToolView, trackCopyResult } from "@/lib/analytics";

const SAMPLE_CSV = `Actual,Predicted
100,95
200,210
300,290
150,160
250,240`;

export function RegressionMetricsCalculator() {
  const [csv, setCsv] = useState(SAMPLE_CSV);

  useEffect(() => {
    trackToolView("regression-metrics-calculator");
  }, []);

  const parsed = useMemo(() => parseRegressionCsv(csv), [csv]);
  const result = useMemo(
    () => (parsed.pairs.length > 0 ? calculateRegressionMetrics(parsed.pairs) : null),
    [parsed]
  );

  useEffect(() => {
    if (result) trackToolCalculation("regression-metrics-calculator");
  }, [result]);

  return (
    <Card>
      <div className="space-y-5">
        <TextareaInput
          id="regression-csv"
          label="Actual, Predicted values (CSV)"
          value={csv}
          onChange={setCsv}
          rows={8}
          monospace
          helpText="One pair per line: actual,predicted. An optional header row is detected automatically."
        />

        {parsed.errors.length > 0 && (
          <WarningBox title="Some rows were skipped">
            <ul className="list-inside list-disc space-y-1">
              {parsed.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </WarningBox>
        )}

        {result && (
          <>
            <ResultGrid
              items={[
                { label: "Rows used", value: formatNumber(result.count) },
                { label: "MAE", value: formatMetric(result.mae) },
                { label: "MSE", value: formatMetric(result.mse) },
                { label: "RMSE", value: formatMetric(result.rmse), emphasis: true },
                { label: "R²", value: formatMetric(result.rSquared) },
                { label: "MAPE", value: result.mape === null ? "Undefined" : `${result.mape.toFixed(2)}%` },
              ]}
            />
            {result.warnings.map((warning) => (
              <InfoBox key={warning} tone="warning">
                {warning}
              </InfoBox>
            ))}
          </>
        )}

        <div className="flex gap-3">
          <CopyButton
            getText={() => (result ? `RMSE: ${formatMetric(result.rmse)}` : "")}
            onCopy={() => trackCopyResult("regression-metrics-calculator")}
          />
          <ResetButton onClick={() => setCsv(SAMPLE_CSV)} />
        </div>
      </div>
    </Card>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { NumberInput } from "@/components/ui/NumberInput";
import { ResultGrid } from "@/components/ui/ResultGrid";
import { CopyButton } from "@/components/ui/CopyButton";
import { ResetButton } from "@/components/ui/ResetButton";
import { WarningBox } from "@/components/ui/InfoBox";
import { validateNumberInput } from "@/lib/validation/number";
import { calculateConfusionMetrics } from "@/lib/calculations/classification";
import { formatMetric, formatPercentage } from "@/lib/utils/format";
import { trackToolCalculation, trackToolView, trackCopyResult } from "@/lib/analytics";

const DEFAULTS = { tp: "50", tn: "40", fp: "5", fn: "5" };

export function ConfusionMatrixCalculator() {
  const [tp, setTp] = useState(DEFAULTS.tp);
  const [tn, setTn] = useState(DEFAULTS.tn);
  const [fp, setFp] = useState(DEFAULTS.fp);
  const [fn, setFn] = useState(DEFAULTS.fn);

  useEffect(() => {
    trackToolView("confusion-matrix-calculator");
  }, []);

  const fields = {
    tp: validateNumberInput(tp, "TP", { allowZero: true }),
    tn: validateNumberInput(tn, "TN", { allowZero: true }),
    fp: validateNumberInput(fp, "FP", { allowZero: true }),
    fn: validateNumberInput(fn, "FN", { allowZero: true }),
  };

  const hasError = Object.values(fields).some((f) => f.error);

  const result = useMemo(() => {
    if (hasError) return null;
    return calculateConfusionMetrics({
      truePositive: fields.tp.value,
      trueNegative: fields.tn.value,
      falsePositive: fields.fp.value,
      falseNegative: fields.fn.value,
    });
  }, [hasError, fields.tp.value, fields.tn.value, fields.fp.value, fields.fn.value]);

  useEffect(() => {
    if (result) trackToolCalculation("confusion-matrix-calculator");
  }, [result]);

  function reset() {
    setTp(DEFAULTS.tp);
    setTn(DEFAULTS.tn);
    setFp(DEFAULTS.fp);
    setFn(DEFAULTS.fn);
  }

  return (
    <Card>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          <NumberInput id="cm-tp" label="True Positive" value={tp} onChange={setTp} min={0} error={fields.tp.error} />
          <NumberInput id="cm-tn" label="True Negative" value={tn} onChange={setTn} min={0} error={fields.tn.error} />
          <NumberInput id="cm-fp" label="False Positive" value={fp} onChange={setFp} min={0} error={fields.fp.error} />
          <NumberInput id="cm-fn" label="False Negative" value={fn} onChange={setFn} min={0} error={fields.fn.error} />
        </div>

        {result && (
          <ResultGrid
            items={[
              { label: "Accuracy", value: result.accuracy === null ? "Undefined" : formatPercentage(result.accuracy * 100), emphasis: true },
              { label: "Precision", value: result.precision === null ? "Undefined" : formatMetric(result.precision) },
              { label: "Recall", value: result.recall === null ? "Undefined" : formatMetric(result.recall) },
              { label: "F1 score", value: result.f1Score === null ? "Undefined" : formatMetric(result.f1Score) },
              { label: "Specificity", value: result.specificity === null ? "Undefined" : formatMetric(result.specificity) },
              { label: "Neg. predictive value", value: result.negativePredictiveValue === null ? "Undefined" : formatMetric(result.negativePredictiveValue) },
              { label: "False positive rate", value: result.falsePositiveRate === null ? "Undefined" : formatMetric(result.falsePositiveRate) },
              { label: "False negative rate", value: result.falseNegativeRate === null ? "Undefined" : formatMetric(result.falseNegativeRate) },
            ]}
          />
        )}

        {result?.warnings.map((warning) => (
          <WarningBox key={warning}>{warning}</WarningBox>
        ))}

        <div className="flex gap-3">
          <CopyButton
            getText={() =>
              result?.f1Score !== null && result?.f1Score !== undefined
                ? `F1 score: ${formatMetric(result.f1Score)}`
                : ""
            }
            onCopy={() => trackCopyResult("confusion-matrix-calculator")}
          />
          <ResetButton onClick={reset} />
        </div>
      </div>
    </Card>
  );
}

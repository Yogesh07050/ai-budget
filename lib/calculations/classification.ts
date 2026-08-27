export interface ConfusionMatrixInput {
  truePositive: number;
  trueNegative: number;
  falsePositive: number;
  falseNegative: number;
}

export interface ConfusionMatrixResult {
  accuracy: number | null;
  precision: number | null;
  recall: number | null;
  f1Score: number | null;
  specificity: number | null;
  negativePredictiveValue: number | null;
  falsePositiveRate: number | null;
  falseNegativeRate: number | null;
  warnings: string[];
}

function safeDivide(numerator: number, denominator: number): number | null {
  if (denominator === 0) return null;
  return numerator / denominator;
}

export function calculateConfusionMetrics(input: ConfusionMatrixInput): ConfusionMatrixResult {
  const { truePositive: tp, trueNegative: tn, falsePositive: fp, falseNegative: fn } = input;
  const warnings: string[] = [];

  if ([tp, tn, fp, fn].some((value) => value < 0)) {
    warnings.push("TP, TN, FP, and FN must all be zero or greater.");
  }

  const total = tp + tn + fp + fn;
  const accuracy = safeDivide(tp + tn, total);
  const precision = safeDivide(tp, tp + fp);
  const recall = safeDivide(tp, tp + fn);
  const specificity = safeDivide(tn, tn + fp);
  const negativePredictiveValue = safeDivide(tn, tn + fn);
  const falsePositiveRate = safeDivide(fp, fp + tn);
  const falseNegativeRate = safeDivide(fn, fn + tp);

  const f1Score =
    precision === null || recall === null || precision + recall === 0
      ? null
      : (2 * precision * recall) / (precision + recall);

  if (total === 0) {
    warnings.push("All values are zero — no metrics can be computed.");
  } else {
    if (precision === null) warnings.push("Precision is undefined because TP + FP = 0.");
    if (recall === null) warnings.push("Recall is undefined because TP + FN = 0.");
    if (specificity === null) warnings.push("Specificity is undefined because TN + FP = 0.");
    if (negativePredictiveValue === null)
      warnings.push("Negative predictive value is undefined because TN + FN = 0.");
  }

  return {
    accuracy,
    precision,
    recall,
    f1Score,
    specificity,
    negativePredictiveValue,
    falsePositiveRate,
    falseNegativeRate,
    warnings,
  };
}

export interface RegressionPair {
  actual: number;
  predicted: number;
}

export interface RegressionMetricsResult {
  count: number;
  mae: number | null;
  mse: number | null;
  rmse: number | null;
  rSquared: number | null;
  mape: number | null;
  warnings: string[];
}

export function calculateRegressionMetrics(pairs: RegressionPair[]): RegressionMetricsResult {
  const warnings: string[] = [];
  const count = pairs.length;

  if (count === 0) {
    return {
      count: 0,
      mae: null,
      mse: null,
      rmse: null,
      rSquared: null,
      mape: null,
      warnings: ["No valid actual/predicted pairs were provided."],
    };
  }

  let absErrorSum = 0;
  let squaredErrorSum = 0;
  let actualSum = 0;

  for (const { actual, predicted } of pairs) {
    const error = actual - predicted;
    absErrorSum += Math.abs(error);
    squaredErrorSum += error * error;
    actualSum += actual;
  }

  const mae = absErrorSum / count;
  const mse = squaredErrorSum / count;
  const rmse = Math.sqrt(mse);

  const actualMean = actualSum / count;
  const totalSumOfSquares = pairs.reduce(
    (sum, { actual }) => sum + (actual - actualMean) ** 2,
    0
  );
  const rSquared = totalSumOfSquares === 0 ? null : 1 - squaredErrorSum / totalSumOfSquares;
  if (rSquared === null) {
    warnings.push("R² is undefined because all actual values are identical (zero variance).");
  }

  const zeroActualCount = pairs.filter(({ actual }) => actual === 0).length;
  let mape: number | null = null;
  if (zeroActualCount > 0) {
    warnings.push(
      `MAPE is undefined because ${zeroActualCount} row(s) have an actual value of zero (division by zero).`
    );
  } else {
    const percentErrorSum = pairs.reduce(
      (sum, { actual, predicted }) => sum + Math.abs((actual - predicted) / actual),
      0
    );
    mape = (percentErrorSum / count) * 100;
  }

  return {
    count,
    mae,
    mse,
    rmse,
    rSquared,
    mape,
    warnings,
  };
}

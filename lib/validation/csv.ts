import type { RegressionPair } from "@/lib/calculations/regression";

export interface CsvParseResult {
  pairs: RegressionPair[];
  errors: string[];
}

export function parseRegressionCsv(text: string): CsvParseResult {
  const errors: string[] = [];
  const pairs: RegressionPair[] = [];

  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return { pairs, errors: ["No data provided."] };
  }

  const firstCells = lines[0].split(",").map((c) => c.trim());
  const hasHeader = firstCells.some((cell) => Number.isNaN(Number(cell)));
  const dataLines = hasHeader ? lines.slice(1) : lines;

  if (dataLines.length === 0) {
    errors.push("No data rows found after the header.");
    return { pairs, errors };
  }

  dataLines.forEach((line, index) => {
    const rowNumber = hasHeader ? index + 2 : index + 1;
    const cells = line.split(",").map((c) => c.trim());

    if (cells.length < 2) {
      errors.push(`Row ${rowNumber}: expected two values (actual, predicted).`);
      return;
    }

    const actual = Number(cells[0]);
    const predicted = Number(cells[1]);

    if (!Number.isFinite(actual) || !Number.isFinite(predicted)) {
      errors.push(`Row ${rowNumber}: "${line}" contains a non-numeric value.`);
      return;
    }

    pairs.push({ actual, predicted });
  });

  return { pairs, errors };
}

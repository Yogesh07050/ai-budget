export interface NumberValidationOptions {
  min?: number;
  max?: number;
  allowZero?: boolean;
}

export interface NumberValidationResult {
  value: number;
  error: string | null;
}

export function validateNumberInput(
  rawValue: string,
  label: string,
  options: NumberValidationOptions = {}
): NumberValidationResult {
  const trimmed = rawValue.trim();

  if (trimmed === "") {
    return { value: 0, error: `${label} is required.` };
  }

  const parsed = Number(trimmed);

  if (!Number.isFinite(parsed)) {
    return { value: 0, error: `${label} must be a valid number.` };
  }

  const min = options.min ?? 0;
  if (options.allowZero === false && parsed === 0) {
    return { value: 0, error: `${label} must be greater than zero.` };
  }
  if (parsed < min) {
    return { value: 0, error: `${label} must be ${min} or greater.` };
  }
  if (options.max !== undefined && parsed > options.max) {
    return { value: 0, error: `${label} must be ${options.max} or less.` };
  }

  return { value: parsed, error: null };
}

import { NumberInput } from "@/components/ui/NumberInput";
import { validateNumberInput, type NumberValidationOptions } from "@/lib/validation/number";

interface PlannerNumberFieldProps extends NumberValidationOptions {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  helpText?: string;
  suffix?: string;
}

export function PlannerNumberField({
  id,
  label,
  value,
  onChange,
  helpText,
  suffix,
  ...validation
}: PlannerNumberFieldProps) {
  const stringValue = Number.isFinite(value) ? String(value) : "";
  const { error } = validateNumberInput(stringValue, label, validation);

  return (
    <NumberInput
      id={id}
      label={label}
      value={stringValue}
      onChange={(next) => {
        const parsed = Number(next);
        onChange(Number.isFinite(parsed) ? parsed : 0);
      }}
      helpText={helpText}
      suffix={suffix}
      min={validation.min}
      error={error}
    />
  );
}

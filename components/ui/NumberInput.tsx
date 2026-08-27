import { cn } from "@/lib/utils/cn";

interface NumberInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helpText?: string;
  error?: string | null;
  min?: number;
  step?: number;
  suffix?: string;
}

export function NumberInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  helpText,
  error,
  min,
  step,
  suffix,
}: NumberInputProps) {
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          min={min}
          step={step}
          aria-describedby={cn(helpText && helpId, error && errorId)}
          aria-invalid={Boolean(error)}
          className={cn(
            "w-full rounded-md border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors",
            "focus:border-accent",
            error ? "border-error-border" : "border-border",
            suffix && "pr-12"
          )}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
      {helpText && !error && (
        <p id={helpId} className="mt-1.5 text-xs text-muted-foreground">
          {helpText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-error-foreground">
          {error}
        </p>
      )}
    </div>
  );
}

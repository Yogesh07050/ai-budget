import { cn } from "@/lib/utils/cn";

interface TextareaInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helpText?: string;
  error?: string | null;
  rows?: number;
  monospace?: boolean;
}

export function TextareaInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  helpText,
  error,
  rows = 8,
  monospace,
}: TextareaInputProps) {
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        aria-describedby={cn(helpText && helpId, error && errorId)}
        aria-invalid={Boolean(error)}
        className={cn(
          "w-full resize-y rounded-md border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors",
          "focus:border-accent",
          error ? "border-error-border" : "border-border",
          monospace && "font-mono"
        )}
      />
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

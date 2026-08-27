import { cn } from "@/lib/utils/cn";

interface SelectOption {
  value: string;
  label: string;
}

interface SelectInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  helpText?: string;
}

export function SelectInput({ id, label, value, onChange, options, helpText }: SelectInputProps) {
  const helpId = `${id}-help`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={helpText ? helpId : undefined}
        className={cn(
          "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors",
          "focus:border-accent"
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {helpText && (
        <p id={helpId} className="mt-1.5 text-xs text-muted-foreground">
          {helpText}
        </p>
      )}
    </div>
  );
}

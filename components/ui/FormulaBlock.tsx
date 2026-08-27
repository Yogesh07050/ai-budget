import type { ReactNode } from "react";

interface FormulaBlockProps {
  children: ReactNode;
  label?: string;
}

export function FormulaBlock({ children, label = "Formula" }: FormulaBlockProps) {
  return (
    <div className="rounded-md border border-border bg-muted p-4">
      <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <code className="block whitespace-pre-wrap font-mono text-sm text-foreground">
        {children}
      </code>
    </div>
  );
}

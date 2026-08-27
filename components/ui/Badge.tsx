import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        className ?? "border-border bg-muted text-muted-foreground"
      )}
    >
      {children}
    </span>
  );
}

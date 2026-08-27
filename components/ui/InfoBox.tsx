import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type Tone = "info" | "warning" | "error" | "success";

const toneClasses: Record<Tone, string> = {
  info: "bg-info border-info-border text-info-foreground",
  warning: "bg-warning border-warning-border text-warning-foreground",
  error: "bg-error border-error-border text-error-foreground",
  success: "bg-success border-success-border text-success-foreground",
};

interface BoxProps {
  children: ReactNode;
  tone?: Tone;
  title?: string;
}

export function InfoBox({ children, tone = "info", title }: BoxProps) {
  return (
    <div
      role={tone === "error" || tone === "warning" ? "alert" : undefined}
      className={cn("rounded-md border p-4 text-sm", toneClasses[tone])}
    >
      {title && <div className="mb-1 font-medium">{title}</div>}
      <div className="text-[0.9em] leading-relaxed opacity-90">{children}</div>
    </div>
  );
}

export function WarningBox({ children, title = "Warning" }: { children: ReactNode; title?: string }) {
  return (
    <InfoBox tone="warning" title={title}>
      {children}
    </InfoBox>
  );
}

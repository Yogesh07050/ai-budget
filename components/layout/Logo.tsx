import { cn } from "@/lib/utils/cn";

/**
 * The AI Budget mark: three descending bars inside a rounded square — a cost
 * breakdown reduced to its smallest legible form. Bars use `currentColor` at
 * descending opacity so the mark works on any background, in both themes,
 * and at favicon size without a second asset.
 */
export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="AI Budget"
      className={cn("shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" className="fill-accent" />
      <rect x="7" y="8.5" width="18" height="4" rx="2" fill="currentColor" opacity="0.95" />
      <rect x="7" y="14" width="12.5" height="4" rx="2" fill="currentColor" opacity="0.7" />
      <rect x="7" y="19.5" width="7" height="4" rx="2" fill="currentColor" opacity="0.45" />
    </svg>
  );
}

/** Mark plus wordmark, used in the navbar and footer. */
export function Logo({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark size={size} className="text-accent-foreground" />
      <span className="text-lg font-semibold tracking-tight text-foreground">AI Budget</span>
    </span>
  );
}

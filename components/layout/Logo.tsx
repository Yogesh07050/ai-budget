import { cn } from "@/lib/utils/cn";

/**
 * The AI Budget mark: a triangle built from three stacked bands.
 *
 * It reads two ways, both of them the product. As a pyramid it is a cost
 * breakdown — a base of infrastructure, a narrowing stack above it. As a
 * delta it is the symbol for change, which is what a budget tool is for.
 *
 * Bands are `currentColor` at descending opacity so one asset works on any
 * background, in either theme, and at favicon size without a second file.
 * The 2px gaps between bands survive down to 16px; solid triangles at that
 * size turn to mush.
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
      {/* Apex */}
      <path d="M16 6 L19.6 12 L12.4 12 Z" fill="currentColor" opacity="0.95" />
      {/* Middle band */}
      <path d="M11.2 14 L20.8 14 L23.8 19 L8.2 19 Z" fill="currentColor" opacity="0.7" />
      {/* Base */}
      <path d="M7 21 L25 21 L28 26 L4 26 Z" fill="currentColor" opacity="0.45" />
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

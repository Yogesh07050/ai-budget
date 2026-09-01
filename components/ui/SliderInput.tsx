"use client";

import { cn } from "@/lib/utils/cn";

interface SliderInputProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Rendered beside the label, e.g. "12,000 users". */
  displayValue?: string;
  helpText?: string;
  /**
   * Log scale suits cost drivers that span orders of magnitude — 100 users
   * and 1,000,000 users on one linear track makes the low end unusable.
   */
  logarithmic?: boolean;
}

/**
 * A slider paired with a numeric field.
 *
 * Cost estimation is exploratory: people want to drag "monthly users" and
 * watch the total move. A bare number input makes that feel like filling in
 * a tax form.
 */
export function SliderInput({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  displayValue,
  helpText,
  logarithmic = false,
}: SliderInputProps) {
  // With a log scale the slider carries a 0–1000 position that maps onto the
  // real range exponentially; the numeric field stays in real units.
  const SLIDER_STEPS = 1000;

  const toSlider = (v: number): number => {
    if (!logarithmic) return v;
    const safeMin = Math.max(min, 1);
    const clamped = Math.min(Math.max(v, safeMin), max);
    const ratio = Math.log(clamped / safeMin) / Math.log(max / safeMin);
    return ratio * SLIDER_STEPS;
  };

  const fromSlider = (pos: number): number => {
    if (!logarithmic) return pos;
    const safeMin = Math.max(min, 1);
    const raw = safeMin * Math.pow(max / safeMin, pos / SLIDER_STEPS);
    // Snap to a readable number so dragging doesn't produce 13,847.2914.
    const magnitude = Math.pow(10, Math.max(0, Math.floor(Math.log10(raw)) - 1));
    return Math.round(raw / magnitude) * magnitude;
  };

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
        <span className="text-sm font-semibold tabular-nums text-foreground">
          {displayValue ?? value.toLocaleString()}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <input
          id={id}
          type="range"
          min={logarithmic ? 0 : min}
          max={logarithmic ? SLIDER_STEPS : max}
          step={logarithmic ? 1 : step}
          value={toSlider(value)}
          onChange={(e) => onChange(fromSlider(Number(e.target.value)))}
          className={cn(
            "h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-muted",
            "[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4",
            "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
            "[&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:transition-transform",
            "[&::-webkit-slider-thumb]:hover:scale-110",
            "[&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full",
            "[&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent"
          )}
        />
        <input
          type="number"
          aria-label={`${label} (exact value)`}
          value={value}
          min={min}
          max={max}
          onChange={(e) => {
            const next = Number(e.target.value);
            if (Number.isFinite(next)) onChange(Math.min(Math.max(next, min), max));
          }}
          className="w-24 rounded-md border border-border bg-background px-2 py-1.5 text-sm tabular-nums text-foreground outline-none transition-colors focus:border-accent"
        />
      </div>

      {helpText && <p className="mt-1.5 text-xs text-muted-foreground">{helpText}</p>}
    </div>
  );
}

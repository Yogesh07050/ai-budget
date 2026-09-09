"use client";

import { useEffect, useRef, useState } from "react";

const DURATION_MS = 350;

/** Ease-out cubic: fast at first, settling gently — reads as responsive. */
function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Tweens a number to its new value instead of snapping.
 *
 * Dragging a slider and watching the total travel makes the relationship
 * between input and cost legible in a way an instant jump does not — you can
 * see which control moves the number a lot and which barely matters.
 *
 * Honours `prefers-reduced-motion`, where the value updates immediately.
 */
export function AnimatedNumber({
  value,
  format,
  className,
}: {
  value: number;
  format: (value: number) => string;
  className?: string;
}) {
  // `null` means "not animating", in which case the incoming value renders
  // directly. Keeping the resting state out of React means the effect never
  // has to call setState just to stand still.
  const [tweened, setTweened] = useState<number | null>(null);
  const displayed = tweened ?? value;

  // What is currently on screen, written only from the animation callback and
  // the effect — never during render. A tween interrupted part-way therefore
  // starts the next one from where the number actually was.
  const onScreenRef = useRef(value);

  useEffect(() => {
    if (!Number.isFinite(value)) {
      onScreenRef.current = value;
      return;
    }

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const from = onScreenRef.current;

    if (reduceMotion || !Number.isFinite(from) || from === value) {
      onScreenRef.current = value;
      return;
    }

    // The first callback establishes the clock, so the tween can't lose time
    // between the effect running and the frame actually firing.
    let start: number | null = null;

    const tick = (now: number) => {
      start ??= now;
      const progress = Math.min((now - start) / DURATION_MS, 1);

      if (progress < 1) {
        const next = from + (value - from) * easeOut(progress);
        onScreenRef.current = next;
        setTweened(next);
        frame = requestAnimationFrame(tick);
      } else {
        // Release control back to the prop so the final text is exact rather
        // than a rounding artefact of the tween.
        onScreenRef.current = value;
        setTweened(null);
      }
    };

    let frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <span className={className} aria-live="polite">
      {format(displayed)}
    </span>
  );
}

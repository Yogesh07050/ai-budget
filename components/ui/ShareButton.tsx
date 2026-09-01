"use client";

import { useState } from "react";
import { Button } from "./Button";
import { buildShareUrl, type ShareableState } from "@/lib/share";

/**
 * Copies a link that reproduces the current calculation.
 *
 * This is the product's main growth loop: with no accounts and no backend,
 * a shared URL is the only way a result travels beyond the person who
 * computed it.
 */
export function ShareButton({
  state,
  defaults,
  onShare,
  label = "Copy share link",
}: {
  state: ShareableState;
  defaults: ShareableState;
  onShare?: () => void;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleClick() {
    const url = buildShareUrl(state, defaults);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onShare?.();
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be unavailable (permissions, insecure context). The URL
      // bar already reflects the state, so the user can still copy manually.
    }
  }

  return (
    <Button type="button" variant="secondary" onClick={handleClick} aria-live="polite">
      {copied ? "Link copied!" : label}
    </Button>
  );
}

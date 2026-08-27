"use client";

import { useState } from "react";
import { Button } from "./Button";

interface CopyButtonProps {
  getText: () => string;
  onCopy?: () => void;
  label?: string;
}

export function CopyButton({ getText, onCopy, label = "Copy result" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleClick() {
    try {
      await navigator.clipboard.writeText(getText());
      setCopied(true);
      onCopy?.();
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can fail (permissions, insecure context). Silently
      // no-op — there is no destructive consequence to a failed copy.
    }
  }

  return (
    <Button type="button" variant="secondary" onClick={handleClick} aria-live="polite">
      {copied ? "Copied!" : label}
    </Button>
  );
}

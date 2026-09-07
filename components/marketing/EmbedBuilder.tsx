"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { SelectInput } from "@/components/ui/SelectInput";
import { siteConfig } from "@/lib/seo/config";

const WIDGETS = [
  { id: "llm-cost", label: "LLM Cost Calculator", height: 720 },
  { id: "tokens", label: "Token Calculator", height: 620 },
  { id: "what-can-i-build", label: "What Can I Build For My Budget?", height: 900 },
];

/**
 * Generates the iframe snippet for an embeddable widget, with a live preview
 * so a publisher can see exactly what their readers will get.
 */
export function EmbedBuilder() {
  const [widget, setWidget] = useState(WIDGETS[0].id);
  const [copied, setCopied] = useState(false);

  const selected = WIDGETS.find((w) => w.id === widget) ?? WIDGETS[0];
  const src = `${siteConfig.url}/embed/${selected.id}`;
  const snippet = `<iframe
  src="${src}"
  width="100%"
  height="${selected.height}"
  style="border:1px solid #e5e5e5;border-radius:8px;"
  title="${selected.label} — AI Budget"
  loading="lazy"
></iframe>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable — the snippet is visible and selectable below.
    }
  }

  return (
    <div className="space-y-5">
      <SelectInput
        id="embed-widget"
        label="Widget"
        value={widget}
        onChange={setWidget}
        options={WIDGETS.map((w) => ({ value: w.id, label: w.label }))}
      />

      <div>
        <span className="mb-1.5 block text-sm font-medium text-foreground">Embed code</span>
        <pre className="overflow-x-auto rounded-md border border-border bg-muted p-4 font-mono text-xs text-foreground">
          {snippet}
        </pre>
        <div className="mt-3">
          <Button type="button" variant="secondary" onClick={copy} aria-live="polite">
            {copied ? "Copied!" : "Copy embed code"}
          </Button>
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium text-foreground">Preview</span>
        <iframe
          src={`/embed/${selected.id}`}
          width="100%"
          height={selected.height}
          className="rounded-md border border-border"
          title={`${selected.label} preview`}
          loading="lazy"
        />
      </div>
    </div>
  );
}

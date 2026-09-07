"use client";

import { useState } from "react";
import { Button } from "./Button";
import { trackExport } from "@/lib/analytics";

export type ExportRow = Record<string, string>;

/**
 * Copy results as a Markdown table or CSV, or print them.
 *
 * Markdown is the one developers actually use — it pastes straight into a
 * PR description, an issue, or a Notion doc, which is exactly where a cost
 * estimate needs to end up to influence a decision.
 *
 * Everything is clipboard-based rather than a file download: the site has no
 * backend, and a copy works identically in every browser and sandbox.
 */
export function ExportButtons({
  rows,
  filename,
  tool,
  summary,
}: {
  rows: ExportRow[];
  /** Used as the Markdown heading and the CSV's suggested name. */
  filename: string;
  tool: string;
  /** Optional line placed above the Markdown table for context. */
  summary?: string;
}) {
  const [copied, setCopied] = useState<"markdown" | "csv" | null>(null);

  if (rows.length === 0) return null;

  const headers = Object.keys(rows[0]);

  function toMarkdown(): string {
    const head = `| ${headers.join(" | ")} |`;
    const rule = `| ${headers.map(() => "---").join(" | ")} |`;
    const body = rows
      // Escape pipes so a value containing one can't break the table.
      .map((row) => `| ${headers.map((h) => (row[h] ?? "").replace(/\|/g, "\\|")).join(" | ")} |`)
      .join("\n");

    const parts = [summary ? `**${summary}**` : "", head, rule, body].filter(Boolean);
    return `${parts.join("\n")}\n\n_Generated with [AI Budget](https://www.aibudget.in)_`;
  }

  function toCsv(): string {
    const escape = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    return [
      headers.map(escape).join(","),
      ...rows.map((row) => headers.map((h) => escape(row[h] ?? "")).join(",")),
    ].join("\n");
  }

  async function copy(format: "markdown" | "csv") {
    try {
      await navigator.clipboard.writeText(format === "markdown" ? toMarkdown() : toCsv());
      setCopied(format);
      trackExport(tool, format);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      // Clipboard can be unavailable in an insecure context; nothing breaks.
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button type="button" variant="secondary" onClick={() => copy("markdown")} aria-live="polite">
        {copied === "markdown" ? "Copied!" : "Copy as Markdown"}
      </Button>
      <Button type="button" variant="secondary" onClick={() => copy("csv")} aria-live="polite">
        {copied === "csv" ? "Copied!" : "Copy as CSV"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          trackExport(tool, "print");
          window.print();
        }}
      >
        Print / PDF
      </Button>
      <span className="sr-only">Suggested filename: {filename}.csv</span>
    </div>
  );
}

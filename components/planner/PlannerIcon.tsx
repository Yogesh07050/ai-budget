import type { AppType } from "@/lib/planner/types";

const PATHS: Record<AppType, string> = {
  chatbot: "M21 12a8 8 0 1 1-3.6-6.7M21 5v5h-5",
  "rag-chatbot": "M4 19h16M4 15h10M4 11h16M4 7h10",
  "document-qa": "M6 3h9l5 5v13H6V3Zm9 0v5h5M9 13h6M9 17h6",
  summarizer: "M4 6h16M4 12h10M4 18h7",
  "content-generator": "m4 20 4-1 11-11-3-3L5 16l-1 4Zm10-13 3 3",
  agent: "M12 3v3M12 18v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M3 12h3M18 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z",
  classification: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  custom: "M4 6h10M4 12h16M4 18h7M17 4v4M13 16v4",
};

export function PlannerIcon({ id }: { id: AppType }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={PATHS[id]} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

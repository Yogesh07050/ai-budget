const STEPS = ["Users", "Usage", "Models", "RAG / Embeddings", "Infrastructure"];

export function BudgetFlowDiagram() {
  return (
    <div className="mx-auto max-w-sm">
      <div className="rounded-lg border border-border bg-card px-5 py-3 text-center text-sm font-semibold text-foreground">
        Your AI Application
      </div>

      {STEPS.map((step) => (
        <div key={step} className="flex flex-col items-center">
          <div aria-hidden="true" className="h-6 w-px bg-border" />
          <div className="w-full rounded-md border border-border bg-muted px-5 py-2.5 text-center text-sm text-muted-foreground">
            {step}
          </div>
        </div>
      ))}

      <div aria-hidden="true" className="mx-auto h-6 w-px bg-border" />
      <div className="rounded-lg border border-accent/30 bg-accent-soft px-5 py-3 text-center text-sm font-semibold text-foreground">
        Monthly AI Budget
      </div>
    </div>
  );
}

import type { FAQItem } from "@/lib/types";

export function FAQSection({ items }: { items: FAQItem[] }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="text-xl font-semibold text-foreground">
        Frequently asked questions
      </h2>
      <div className="mt-4 divide-y divide-border rounded-lg border border-border">
        {items.map((item) => (
          <details key={item.question} className="group p-4 open:bg-muted/40">
            <summary className="cursor-pointer list-none text-sm font-medium text-foreground marker:content-none">
              <span className="flex items-center justify-between gap-4">
                {item.question}
                <span aria-hidden="true" className="text-muted-foreground group-open:rotate-45">
                  +
                </span>
              </span>
            </summary>
            <p className="mt-2 text-sm text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

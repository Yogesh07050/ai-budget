import Link from "next/link";
import { Container } from "./Container";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/planner", label: "Planner" },
      { href: "/tools", label: "Tools" },
      { href: "/tools/model-comparison", label: "Model Comparison" },
      { href: "/learn", label: "Learn" },
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border">
      <Container className="py-12">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-2">
            <div className="text-lg font-semibold text-foreground">AI Budget</div>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground">
              Plan the cost of your AI application before you build it — free calculators plus a
              guided budget planner, no signup required.
            </p>
          </div>
          {columns.map((column) => (
            <div key={column.title}>
              <div className="text-sm font-medium text-foreground">{column.title}</div>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-border pt-6">
          <p className="text-xs text-muted-foreground">
            Estimates only — actual cost may vary. Verify current pricing against the provider&apos;s
            official documentation before making a purchasing decision.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            © {new Date().getFullYear()} AI Budget. All calculations run in your browser.
          </p>
        </div>
      </Container>
    </footer>
  );
}

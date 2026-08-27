import Link from "next/link";
import { Container } from "./Container";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/tools", label: "Tools" },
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
            <div className="text-lg font-semibold text-foreground">AIKit</div>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground">
              AI Engineering Toolkit — fast, practical utilities for LLM and ML engineering,
              free and without signup.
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
            Calculations are estimates and should be verified against the pricing/model
            documentation of the provider being used.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            © {new Date().getFullYear()} AIKit. All calculations run in your browser.
          </p>
        </div>
      </Container>
    </footer>
  );
}

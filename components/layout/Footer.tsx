import Link from "next/link";
import { Container } from "./Container";
import { Logo } from "./Logo";

const columns = [
  {
    title: "Tools",
    links: [
      { href: "/tools", label: "All tools" },
      { href: "/tools/tokenizer-playground", label: "Tokenizer Playground" },
      { href: "/tools/what-can-i-build", label: "Budget → Capability" },
      { href: "/tools/agent-cost-calculator", label: "Agent Cost" },
      { href: "/tools/gpu-vram-calculator", label: "GPU VRAM" },
    ],
  },
  {
    title: "Reference",
    links: [
      { href: "/pricing", label: "Pricing database" },
      { href: "/templates", label: "Cost templates" },
      { href: "/glossary", label: "Glossary" },
      { href: "/learn", label: "Guides" },
      { href: "/search", label: "Search" },
    ],
  },
  {
    title: "Build on it",
    links: [
      { href: "/widgets", label: "Embed a widget" },
      { href: "/api/pricing", label: "Pricing API" },
      { href: "/llms.txt", label: "llms.txt" },
      { href: "/feed.xml", label: "Price change RSS" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/about", label: "About" },
      { href: "/changelog", label: "Changelog" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border">
      <Container className="py-12">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-6">
          <div className="col-span-2">
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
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
            © {new Date().getFullYear()} AI Budget. All calculations run in your browser. Press{" "}
            <kbd className="font-mono">⌘K</kbd> to search.
          </p>
        </div>
      </Container>
    </footer>
  );
}

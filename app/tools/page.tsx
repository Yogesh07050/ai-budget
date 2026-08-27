import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { ToolsExplorer } from "@/components/tools/ToolsExplorer";
import { TOOL_CATEGORIES, TOOLS } from "@/lib/tools";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({
  title: "AI Engineering Tools",
  description:
    "Browse every AI Budget calculator: LLM cost, tokens, embeddings, RAG chunking, context windows, and ML metrics.",
  path: "/tools",
});

export default function ToolsPage() {
  return (
    <Container className="py-12">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/tools", label: "Tools" }]} />
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        AI Engineering Tools
      </h1>
      <p className="mt-3 max-w-2xl text-base text-muted-foreground">
        Every calculator on AI Budget runs entirely in your browser — free, instant, and without
        signup.
      </p>

      <ToolsExplorer categories={TOOL_CATEGORIES} tools={TOOLS} />
    </Container>
  );
}

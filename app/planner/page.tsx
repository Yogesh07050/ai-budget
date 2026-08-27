import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PlannerWizard } from "@/components/planner/PlannerWizard";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildMetadata } from "@/lib/seo/metadata";
import { softwareApplicationJsonLd } from "@/lib/seo/structured-data";

const PATH = "/planner";
const NAME = "AI Budget Planner";
const DESCRIPTION =
  "Estimate the monthly cost of your AI application in a guided, step-by-step planner covering usage, model choice, RAG, and infrastructure.";

export const metadata: Metadata = buildMetadata({
  title: NAME,
  description: DESCRIPTION,
  path: PATH,
});

export default function PlannerPage() {
  return (
    <Container className="py-12">
      <JsonLd data={softwareApplicationJsonLd({ name: NAME, description: DESCRIPTION, path: PATH })} />

      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/planner", label: "Plan" }]} />
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Plan your AI budget
      </h1>
      <p className="mt-3 max-w-2xl text-base text-muted-foreground">
        Tell us what you&apos;re building and how you expect people to use it — we&apos;ll
        estimate the monthly cost and break down where it comes from.
      </p>

      <div className="mt-8">
        <PlannerWizard />
      </div>
    </Container>
  );
}

import Link from "next/link";
import { ArrowRight, BrainCircuit, FileSearch, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    title: "Structured Reasoning",
    description:
      "Break complex problems into smaller steps, critique the answer, and produce a clear final explanation.",
    icon: BrainCircuit,
    href: "/reason",
  },
  {
    title: "Codebase Security Scan",
    description:
      "Analyze repositories for vulnerabilities, risky patterns, and bugs with severity, confidence, and remediation.",
    icon: ShieldAlert,
    href: "/scan",
  },
  {
    title: "Evaluation Harness",
    description:
      "Measure true positives, false positives, and output quality as prompts and scanners improve over time.",
    icon: FileSearch,
    href: "/evals",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="space-y-6">
        <div className="inline-flex items-center rounded-full border px-3 py-1 text-xs text-muted-foreground">
          Phase 1 foundation · Next.js app shell
        </div>
        <div className="max-w-3xl space-y-4">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            The AI system for structured reasoning and codebase security analysis.
          </h1>
          <p className="text-lg text-muted-foreground">
            Decompose complex problems, validate findings, reduce false positives, and produce
            auditable reports with workers and processors for bulk scans.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/reason">
              Start reasoning
              <ArrowRight />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/scan">Run a security scan</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <feature.icon className="size-5" />
              </div>
              <CardTitle>{feature.title}</CardTitle>
              <CardDescription>{feature.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="ghost" className="px-0" asChild>
                <Link href={feature.href}>
                  Open
                  <ArrowRight />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}

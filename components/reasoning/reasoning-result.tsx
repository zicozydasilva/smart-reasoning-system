"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StageCard } from "@/components/reasoning/stage-card";
import type { ReasoningRun } from "@/lib/reasoning/schemas";

type ReasoningResultProps = {
  run: ReasoningRun;
};

export function ReasoningResult({ run }: ReasoningResultProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Final Answer</CardTitle>
            <Badge>{run.mode}</Badge>
            <Badge variant="secondary">Quality {run.critique.qualityScore}/100</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-base font-medium">{run.finalAnswer.directAnswer}</p>
          <div>
            <p className="mb-2 font-medium">Steps</p>
            <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
              {run.finalAnswer.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <Button
            variant="outline"
            onClick={() => navigator.clipboard.writeText(run.finalAnswer.directAnswer)}
          >
            Copy final answer
          </Button>
        </CardContent>
      </Card>

      <StageCard title="Problem Intake" description="Structured restatement of the user problem." step={1}>
        <p>{run.intake.restatedProblem}</p>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <p className="font-medium">Domain</p>
            <p className="text-muted-foreground">{run.intake.domain}</p>
          </div>
          <div>
            <p className="font-medium">Intent</p>
            <p className="text-muted-foreground">{run.intake.userIntent}</p>
          </div>
        </div>
        <div>
          <p className="font-medium">Assumptions</p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            {run.intake.assumptions.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </StageCard>

      <StageCard title="Decomposition Plan" description="Smaller subproblems the system will solve." step={2}>
        <div className="space-y-3">
          {run.plan.subproblems.map((subproblem) => (
            <div key={subproblem.id} className="rounded-lg border p-4">
              <p className="font-medium">{subproblem.title}</p>
              <p className="mt-1 text-muted-foreground">{subproblem.description}</p>
              <p className="mt-2 text-xs text-muted-foreground">{subproblem.whyItMatters}</p>
            </div>
          ))}
        </div>
      </StageCard>

      <StageCard title="Subproblem Answers" description="Focused answers for each part of the plan." step={3}>
        <div className="space-y-3">
          {run.subAnswers.map((answer) => (
            <div key={answer.subproblemId} className="rounded-lg border p-4">
              <div className="mb-2 flex items-center gap-2">
                <Badge variant="outline">{answer.confidence} confidence</Badge>
              </div>
              <p>{answer.answer}</p>
              <p className="mt-2 text-muted-foreground">{answer.reasoningSummary}</p>
            </div>
          ))}
        </div>
      </StageCard>

      <StageCard title="Critique And Validation" description="Checks for weak claims and missing assumptions." step={4}>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="font-medium">Gaps</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {run.critique.gaps.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium">Corrections</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {run.critique.corrections.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </StageCard>

      <StageCard title="Caveats And Next Steps" description="What to watch for after the recommendation." step={5}>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="font-medium">Caveats</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {run.finalAnswer.caveats.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium">Next steps</p>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {run.finalAnswer.nextSteps.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </StageCard>
    </div>
  );
}

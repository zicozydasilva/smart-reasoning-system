import { LoaderCircle } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type LoadingPanelProps = {
  title: string;
  description: string;
  stages?: string[];
  activeStage?: string;
};

export function LoadingPanel({ title, description, stages, activeStage }: LoadingPanelProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <LoaderCircle className="size-5 animate-spin text-primary" />
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      {stages?.length ? (
        <CardContent className="space-y-2">
          {stages.map((stage) => {
            const isActive = stage === activeStage;
            return (
              <div
                key={stage}
                className={`rounded-md border px-3 py-2 text-sm ${
                  isActive ? "border-primary/40 bg-primary/5 text-foreground" : "text-muted-foreground"
                }`}
              >
                {stage}
              </div>
            );
          })}
        </CardContent>
      ) : null}
    </Card>
  );
}

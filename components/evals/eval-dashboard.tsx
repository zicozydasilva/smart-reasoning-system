"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3, Play, RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { EvalRun } from "@/lib/evals/schemas";
import type { EvalRunSummary } from "@/lib/storage/eval-runs";

type EvalsApiResponse =
  | {
      ok: true;
      runs: EvalRunSummary[];
      latest: EvalRun | null;
    }
  | { ok: false; error: string };

type EvalRunResponse = { ok: true; run: EvalRun } | { ok: false; error: string };

const kindVariant: Record<string, "danger" | "success" | "warning"> = {
  vulnerable: "danger",
  safe: "success",
  suspicious: "warning",
};

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function EvalDashboard() {
  const [runs, setRuns] = useState<EvalRunSummary[]>([]);
  const [latest, setLatest] = useState<EvalRun | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEvals = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/evals");
      const payload = (await response.json()) as EvalsApiResponse;

      if (!response.ok || !payload.ok) {
        setError(!payload.ok ? payload.error : "Failed to load evaluation runs.");
        return;
      }

      setRuns(payload.runs);
      setLatest(payload.latest);
    } catch {
      setError("Could not load evaluation runs.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvals();
  }, [loadEvals]);

  async function handleRunEvals() {
    setIsRunning(true);
    setError(null);

    try {
      const response = await fetch("/api/evals", { method: "POST" });
      const payload = (await response.json()) as EvalRunResponse;

      if (!response.ok || !payload.ok) {
        setError(!payload.ok ? payload.error : "Evaluation run failed.");
        return;
      }

      setLatest(payload.run);
      await loadEvals();
    } catch {
      setError("Evaluation run failed.");
    } finally {
      setIsRunning(false);
    }
  }

  const metrics = latest?.metrics;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="inline-flex items-center rounded-full border px-3 py-1 text-xs text-muted-foreground">
            Phase 9 · evaluation harness
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Evaluation Dashboard</h1>
          <p className="text-muted-foreground">
            Measure scanner quality with golden vulnerable, safe, and suspicious samples.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void loadEvals()} disabled={isLoading}>
            <RefreshCw />
            Refresh
          </Button>
          <Button onClick={() => void handleRunEvals()} disabled={isRunning}>
            <Play />
            {isRunning ? "Running..." : "Run eval suite"}
          </Button>
        </div>
      </div>

      {error ? (
        <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {metrics ? (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Baseline score</CardDescription>
              <CardTitle className="text-3xl">{metrics.baselineScore}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">F1 score × 100</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Precision</CardDescription>
              <CardTitle className="text-3xl">{formatPercent(metrics.precision)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              TP {metrics.truePositives} · FP {metrics.falsePositives}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Recall</CardDescription>
              <CardTitle className="text-3xl">{formatPercent(metrics.recall)}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              TP {metrics.truePositives} · FN {metrics.falseNegatives}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Versions</CardDescription>
              <CardTitle className="text-base">{latest?.scannerVersion}</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Prompt: {latest?.promptVersion}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <BarChart3 className="size-5" />
            </div>
            <CardTitle>No baseline yet</CardTitle>
            <CardDescription>
              Run the evaluation suite to establish a baseline score for the current scanner rules.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {latest ? (
        <Card>
          <CardHeader>
            <CardTitle>Latest case results</CardTitle>
            <CardDescription>
              {latest.caseResults.filter((result) => result.passed).length}/{latest.caseResults.length}{" "}
              cases passed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {latest.caseResults.map((result) => (
              <div key={result.caseId} className="rounded-lg border p-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{result.caseName}</p>
                  <Badge variant={kindVariant[result.kind]}>{result.kind}</Badge>
                  <Badge variant={result.passed ? "success" : "danger"}>
                    {result.passed ? "passed" : "failed"}
                  </Badge>
                </div>
                <p className="mt-2 text-muted-foreground">
                  TP {result.truePositives.length} · FP {result.falsePositives.length} · FN{" "}
                  {result.falseNegatives.length}
                </p>
                {result.falseNegatives.length > 0 ? (
                  <p className="mt-2 text-destructive">
                    Missed:{" "}
                    {result.falseNegatives
                      .map((finding) => `${finding.ruleId}${finding.filePath ? ` (${finding.filePath})` : ""}`)
                      .join(", ")}
                  </p>
                ) : null}
                {result.falsePositives.length > 0 ? (
                  <p className="mt-1 text-amber-400">
                    Extra:{" "}
                    {result.falsePositives
                      .map((finding) => `${finding.ruleId} (${finding.filePath})`)
                      .join(", ")}
                  </p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Run history</CardTitle>
          <CardDescription>Stored evaluation runs for comparing scanner changes over time.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {isLoading ? <p className="text-muted-foreground">Loading history...</p> : null}
          {!isLoading && runs.length === 0 ? (
            <p className="text-muted-foreground">No evaluation runs stored yet.</p>
          ) : null}
          {runs.map((run) => (
            <div key={run.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
              <div>
                <p className="font-medium">Score {run.baselineScore}</p>
                <p className="text-xs text-muted-foreground">
                  {run.scannerVersion} · {run.promptVersion} ·{" "}
                  {new Date(run.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">
                  {run.passedCases}/{run.totalCases} passed
                </Badge>
                <Badge variant="secondary">P {formatPercent(run.precision)}</Badge>
                <Badge variant="secondary">R {formatPercent(run.recall)}</Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

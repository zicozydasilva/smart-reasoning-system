"use client";

import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";

import { ReasoningHistoryPanel } from "@/components/history/reasoning-history-panel";
import { ReasoningResult } from "@/components/reasoning/reasoning-result";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingPanel } from "@/components/shared/loading-panel";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { reasoningExamplePromptList } from "@/lib/fixtures/reasoning";
import type { ReasoningMode, ReasoningRun } from "@/lib/reasoning/schemas";
import { validateReasoningInput } from "@/lib/validation/form";

const modes: { value: ReasoningMode; label: string }[] = [
  { value: "general", label: "General reasoning" },
  { value: "technical", label: "Technical debugging" },
  { value: "decision", label: "Decision analysis" },
  { value: "learning", label: "Learning explanation" },
  { value: "security", label: "Security analysis" },
];

const pipelineStages = [
  "Problem intake",
  "Decomposition planning",
  "Subproblem solving",
  "Critique and validation",
  "Final synthesis",
];

type ApiReasonResponse =
  | { ok: true; run: ReasoningRun }
  | { ok: false; error: string; code?: string; details?: string[] };

export function ReasoningWorkspace() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<ReasoningMode>("general");
  const [isLoading, setIsLoading] = useState(false);
  const [activeStage, setActiveStage] = useState<string>();
  const [result, setResult] = useState<ReasoningRun | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const examples = useMemo(() => reasoningExamplePromptList[mode], [mode]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const validation = validateReasoningInput(input, mode);
    if (!validation.success) {
      setValidationErrors(validation.error.issues);
      return;
    }

    setValidationErrors([]);
    setRequestError(null);
    setResult(null);
    setIsLoading(true);

    const stageTimer = window.setInterval(() => {
      setActiveStage((current) => {
        const currentIndex = current ? pipelineStages.indexOf(current) : -1;
        const nextIndex = (currentIndex + 1) % pipelineStages.length;
        return pipelineStages[nextIndex];
      });
    }, 1200);

    try {
      const response = await fetch("/api/reason", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(validation.data),
      });

      const payload = (await response.json()) as ApiReasonResponse;

      if (!response.ok || !payload.ok) {
        const message =
          !payload.ok && payload.details?.length
            ? `${payload.error}: ${payload.details.join(", ")}`
            : !payload.ok
              ? payload.error
              : "Reasoning request failed.";
        setRequestError(message);
        return;
      }

      setResult(payload.run);
      setHistoryRefreshKey((value) => value + 1);
    } catch {
      setRequestError("Could not reach the reasoning API. Check that the dev server is running.");
    } finally {
      window.clearInterval(stageTimer);
      setIsLoading(false);
      setActiveStage(undefined);
    }
  }

  function handleReset() {
    setInput("");
    setResult(null);
    setIsLoading(false);
    setActiveStage(undefined);
    setValidationErrors([]);
    setRequestError(null);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-card p-6">
        <div className="space-y-2">
          <Label htmlFor="reasoning-mode">Reasoning mode</Label>
          <select
            id="reasoning-mode"
            value={mode}
            onChange={(event) => setMode(event.target.value as ReasoningMode)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {modes.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="reasoning-input">Complex problem</Label>
          <Textarea
            id="reasoning-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Describe the problem you want the system to reason through..."
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setInput(example)}
              className="rounded-full border px-3 py-1 text-left text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {example}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={isLoading}>
            <Sparkles />
            Run reasoning
          </Button>
          <Button type="button" variant="outline" onClick={handleReset}>
            Reset
          </Button>
        </div>

        {validationErrors.length > 0 ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <p className="font-medium">Invalid input</p>
            <ul className="mt-1 list-disc pl-5">
              {validationErrors.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {requestError ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <p className="font-medium">Reasoning failed</p>
            <p className="mt-1">{requestError}</p>
          </div>
        ) : null}
      </form>

      {isLoading ? (
        <LoadingPanel
          title="Running reasoning pipeline"
          description="Calling the LLM for intake, decomposition, solving, critique, and synthesis."
          stages={pipelineStages}
          activeStage={activeStage}
        />
      ) : null}

      {!isLoading && !result ? (
        <EmptyState
          title="No reasoning result yet"
          description="Submit a complex problem to get a structured answer from the live reasoning pipeline."
        />
      ) : null}

      {result ? <ReasoningResult run={result} /> : null}
      </div>

      <ReasoningHistoryPanel
        refreshKey={historyRefreshKey}
        onSelect={(run) => {
          setResult(run);
          setRequestError(null);
        }}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";

import { ScanHistoryPanel } from "@/components/history/scan-history-panel";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingPanel } from "@/components/shared/loading-panel";
import { ScanReportView } from "@/components/security/scan-report-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { scanExampleCode, scanExamplePrompts } from "@/lib/fixtures/security-report";
import type { ScanReport } from "@/lib/jobs/schemas";
import type { ScanJobSummary } from "@/lib/storage/scan-reports";
import { validateScanInput } from "@/lib/validation/form";

const scanStages = [
  "Repository mapping",
  "Static risk scanning",
  "Contextual review",
  "Exploitability analysis",
  "Remediation planning",
  "Report generation",
];

const stageLabels: Record<string, string> = {
  queued: "Queued",
  mapping: "Repository mapping",
  scanning: "Static risk scanning",
  reviewing: "Contextual review",
  reporting: "Report generation",
  completed: "Completed",
  failed: "Failed",
};

type ScanQueueResponse =
  | { ok: true; jobId: string; status: ScanJobSummary }
  | { ok: false; error: string; details?: string[] };

type ScanStatusResponse =
  | { ok: true; status: ScanJobSummary; report: ScanReport | null }
  | { ok: false; error: string };

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function ScanWorkspace() {
  const router = useRouter();
  const [repositoryName, setRepositoryName] = useState("nextjs-api-sample");
  const [codeSample, setCodeSample] = useState(scanExampleCode);
  const [isLoading, setIsLoading] = useState(false);
  const [activeStage, setActiveStage] = useState<string>();
  const [jobStatus, setJobStatus] = useState<ScanJobSummary | null>(null);
  const [report, setReport] = useState<ScanReport | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  async function pollScanStatus(jobId: string) {
    for (let attempt = 0; attempt < 60; attempt += 1) {
      const response = await fetch(`/api/scan/${jobId}/status`);
      const payload = (await response.json()) as ScanStatusResponse;

      if (!response.ok || !payload.ok) {
        throw new Error(!payload.ok ? payload.error : "Failed to fetch scan status.");
      }

      setJobStatus(payload.status);
      setActiveStage(stageLabels[payload.status.currentStage] ?? payload.status.currentStage);

      if (payload.status.status === "completed" && payload.report) {
        setReport(payload.report);
        return;
      }

      if (payload.status.status === "failed") {
        throw new Error(payload.status.errorMessage ?? "Scan job failed.");
      }

      await sleep(1000);
    }

    throw new Error("Scan job timed out while waiting for completion.");
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const validation = validateScanInput(repositoryName, codeSample);
    if (!validation.success) {
      setValidationErrors(validation.error.issues);
      return;
    }

    setValidationErrors([]);
    setRequestError(null);
    setReport(null);
    setJobStatus(null);
    setIsLoading(true);
    setActiveStage(stageLabels.queued);

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...validation.data,
          codeSample,
        }),
      });

      const payload = (await response.json()) as ScanQueueResponse;

      if (!response.ok || !payload.ok) {
        const message =
          !payload.ok && payload.details?.length
            ? `${payload.error}: ${payload.details.join(", ")}`
            : !payload.ok
              ? payload.error
              : "Scan request failed.";
        setRequestError(message);
        return;
      }

      setJobStatus(payload.status);
      await pollScanStatus(payload.jobId);
      setHistoryRefreshKey((value) => value + 1);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Scan request failed.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleViewDemoReport() {
    router.push("/scan/scan-demo-001");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-card p-6">
          <div className="space-y-2">
            <Label htmlFor="repository-name">Repository or sample name</Label>
            <Input
              id="repository-name"
              value={repositoryName}
              onChange={(event) => setRepositoryName(event.target.value)}
              placeholder="my-nextjs-app"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="code-sample">Pasted code sample</Label>
            <p className="text-xs text-muted-foreground">
              Paste one file or multiple files using{" "}
              <code className="rounded bg-muted px-1">{"// file: path/to/file.ts"}</code> delimiters
              between sections.
            </p>
            <Textarea
              id="code-sample"
              value={codeSample}
              onChange={(event) => setCodeSample(event.target.value)}
              className="min-h-48 font-mono text-xs"
              placeholder="Paste an API route, auth helper, or config file..."
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {scanExamplePrompts.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  if (example === "nextjs-api-sample") {
                    setRepositoryName(example);
                    setCodeSample(scanExampleCode);
                  } else {
                    setCodeSample(example);
                  }
                }}
                className="rounded-full border px-3 py-1 text-left text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
              >
                {example}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={isLoading}>
              <ShieldAlert />
              Start scan
            </Button>
            <Button type="button" variant="outline" onClick={handleViewDemoReport}>
              View demo report
            </Button>
          </div>

          {validationErrors.length > 0 ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <p className="font-medium">Invalid scan input</p>
              <ul className="mt-1 list-disc pl-5">
                {validationErrors.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {requestError ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <p className="font-medium">Scan failed</p>
              <p className="mt-1">{requestError}</p>
            </div>
          ) : null}
        </form>

        {jobStatus ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-4 text-sm">
            <span className="font-medium">Job status:</span>
            <Badge variant="outline">{jobStatus.status}</Badge>
            <Badge variant="secondary">{jobStatus.currentStage}</Badge>
            <span className="text-muted-foreground">
              {jobStatus.processedFiles}/{jobStatus.totalFiles} files
            </span>
          </div>
        ) : null}

        {isLoading ? (
          <LoadingPanel
            title="Processing scan job"
            description="The scan request returned immediately and processors are running in the background."
            stages={scanStages}
            activeStage={activeStage}
          />
        ) : null}

        {!isLoading && !report ? (
          <EmptyState
            title="No scan report yet"
            description="Paste a code sample to queue a background scan job, or open the demo report."
            action={
              <Button variant="outline" asChild>
                <Link href="/scan/scan-demo-001">Open demo report</Link>
              </Button>
            }
          />
        ) : null}

        {report ? <ScanReportView report={report} /> : null}
      </div>

      <ScanHistoryPanel refreshKey={historyRefreshKey} />
    </div>
  );
}

"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Confidence, Finding, FindingStatus, Severity } from "@/lib/security/schemas";

const severityVariant: Record<Severity, "danger" | "warning" | "secondary" | "muted" | "outline"> = {
  critical: "danger",
  high: "danger",
  medium: "warning",
  low: "secondary",
  info: "muted",
};

const confidenceVariant: Record<Confidence, "success" | "warning" | "outline"> = {
  high: "success",
  medium: "warning",
  low: "outline",
};

type FindingCardProps = {
  finding: Finding;
  scanJobId?: string;
  onStatusChange?: (finding: Finding) => void;
};

type FindingUpdateResponse =
  | { ok: true; finding: Finding | null }
  | { ok: false; error: string; code?: string };

export function FindingCard({ finding, scanJobId, onStatusChange }: FindingCardProps) {
  const [currentFinding, setCurrentFinding] = useState(finding);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function updateStatus(status: FindingStatus, approved = false) {
    if (!scanJobId) {
      return;
    }

    setIsUpdating(true);
    setError(null);

    try {
      const response = await fetch(`/api/scan/${scanJobId}/findings/${currentFinding.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status, approved }),
      });

      const payload = (await response.json()) as FindingUpdateResponse;

      if (!response.ok || !payload.ok || !payload.finding) {
        setError(!payload.ok ? payload.error : "Failed to update finding status.");
        return;
      }

      setCurrentFinding(payload.finding);
      onStatusChange?.(payload.finding);
    } catch {
      setError("Failed to update finding status.");
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-base">{currentFinding.title}</CardTitle>
          <Badge variant={severityVariant[currentFinding.severity]}>{currentFinding.severity}</Badge>
          <Badge variant={confidenceVariant[currentFinding.confidence]}>
            {currentFinding.confidence} confidence
          </Badge>
          <Badge variant="outline">{currentFinding.status}</Badge>
        </div>
        <CardDescription>{currentFinding.filePath}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{currentFinding.category}</Badge>
          {currentFinding.ruleId ? <Badge variant="secondary">rule: {currentFinding.ruleId}</Badge> : null}
        </div>
        <p>{currentFinding.description}</p>
        {currentFinding.confidenceExplanation ? (
          <div className="rounded-md border border-primary/20 bg-primary/5 p-3">
            <p className="font-medium">Why this confidence level?</p>
            <p className="mt-1 text-muted-foreground">{currentFinding.confidenceExplanation}</p>
          </div>
        ) : null}
        <div>
          <p className="font-medium">Evidence</p>
          <pre className="mt-1 overflow-x-auto rounded-md bg-muted p-3 text-xs text-muted-foreground">
            {currentFinding.evidence}
          </pre>
        </div>
        <div>
          <p className="font-medium">Remediation</p>
          <p className="text-muted-foreground">{currentFinding.remediation}</p>
        </div>
        {currentFinding.processorTrace && currentFinding.processorTrace.length > 0 ? (
          <div>
            <p className="font-medium">Processor trace</p>
            <div className="mt-1 flex flex-wrap gap-2">
              {currentFinding.processorTrace.map((processor) => (
                <Badge key={processor} variant="outline">
                  {processor}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}
        {scanJobId ? (
          <div className="flex flex-wrap gap-2 border-t pt-3">
            <Button
              size="sm"
              variant="outline"
              disabled={isUpdating || currentFinding.status === "needs_review"}
              onClick={() => void updateStatus("needs_review")}
            >
              Needs review
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={isUpdating || currentFinding.status === "false_positive"}
              onClick={() => void updateStatus("false_positive", true)}
            >
              Mark false positive
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={isUpdating || currentFinding.status === "fixed"}
              onClick={() => void updateStatus("fixed", true)}
            >
              Mark fixed
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={isUpdating || currentFinding.status === "open"}
              onClick={() => void updateStatus("open")}
            >
              Reopen
            </Button>
          </div>
        ) : null}
        {error ? <p className="text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  );
}

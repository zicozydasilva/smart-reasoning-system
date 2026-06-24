"use client";

import { Download } from "lucide-react";

import { AuditTrailView } from "@/components/security/audit-trail-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FindingCard } from "@/components/security/finding-card";
import type { ScanReport } from "@/lib/jobs/schemas";

type ScanReportViewProps = {
  report: ScanReport;
};

export function ScanReportView({ report }: ScanReportViewProps) {
  const severityCounts = report.findings.reduce<Record<string, number>>((acc, finding) => {
    acc[finding.severity] = (acc[finding.severity] ?? 0) + 1;
    return acc;
  }, {});

  const reviewCount = report.findings.filter((finding) => finding.status === "needs_review").length;
  const falsePositiveCount = report.findings.filter(
    (finding) => finding.status === "false_positive",
  ).length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{report.repositoryName}</CardTitle>
              <Badge variant="success">{report.status}</Badge>
              <Badge variant="outline">{report.sourceType}</Badge>
              <Badge variant="outline">Phase 10 · guardrails on</Badge>
            </div>
            <Button variant="outline" size="sm" asChild>
              <a href={`/api/scan/${report.id}/export`} download>
                <Download />
                Export Markdown
              </a>
            </Button>
          </div>
          <CardDescription>{report.summary.riskOverview}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm md:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Framework</p>
            <p className="font-medium">{report.summary.framework}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Files scanned</p>
            <p className="font-medium">
              {report.processedFiles}/{report.totalFiles}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Findings</p>
            <p className="font-medium">{report.findings.length}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(severityCounts).map(([severity, count]) => (
              <Badge key={severity} variant="outline">
                {severity}: {count}
              </Badge>
            ))}
            {reviewCount > 0 ? (
              <Badge variant="warning">{reviewCount} need review</Badge>
            ) : null}
            {falsePositiveCount > 0 ? (
              <Badge variant="secondary">{falsePositiveCount} false positives</Badge>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Scanned Paths</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {report.summary.scannedPaths.map((path) => (
            <div key={path} className="rounded-md border px-3 py-2 font-mono text-xs">
              {path}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Findings</h2>
        {report.findings.length === 0 ? (
          <p className="text-sm text-muted-foreground">No security issues were detected in the scanned files.</p>
        ) : null}
        {report.findings.map((finding) => (
          <FindingCard key={finding.id} finding={finding} scanJobId={report.id} />
        ))}
      </div>

      <AuditTrailView events={report.auditEvents} />
    </div>
  );
}

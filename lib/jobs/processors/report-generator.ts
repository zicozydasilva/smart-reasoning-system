import type { ScanReport } from "@/lib/jobs/schemas";
import type { ProcessorResult, ScanPipelineContext } from "@/lib/jobs/types";
import { redactSecrets } from "@/lib/security/redact";

export function runReportGenerator(
  context: ScanPipelineContext,
  createdAt: string,
): ProcessorResult<{ report: ScanReport }> {
  const highConfidenceCount = context.confirmedFindings.filter(
    (finding) => finding.confidence === "high",
  ).length;
  const reviewCount = context.confirmedFindings.filter(
    (finding) => finding.status === "needs_review",
  ).length;

  const report: ScanReport = {
    id: context.jobId,
    repositoryName: context.repositoryName,
    sourceType: context.sourceType,
    status: "completed",
    currentStage: "completed",
    totalFiles: context.scannedPaths.length,
    processedFiles: context.scannedPaths.length,
    createdAt,
    summary: {
      framework: context.framework,
      packageManager: context.packageManager,
      scannedPaths: context.scannedPaths,
      skippedPaths: context.skippedPaths,
      riskOverview:
        context.confirmedFindings.length === 0
          ? "No high-confidence issues were detected in the pasted sample."
          : `Detected ${context.confirmedFindings.length} findings, including ${highConfidenceCount} high-confidence issue(s)${reviewCount > 0 ? ` and ${reviewCount} item(s) flagged for human review` : ""}. Evidence in this report has been redacted for safer sharing.`,
    },
    findings: context.confirmedFindings.map((finding, index) => ({
      id: `${context.jobId}-finding-${index + 1}`,
      filePath: finding.filePath,
      title: finding.title,
      description: redactSecrets(finding.description),
      category: finding.category,
      severity: finding.severity,
      confidence: finding.confidence,
      status: finding.status,
      evidence: redactSecrets(finding.evidence),
      remediation: finding.remediation,
      ruleId: finding.ruleId,
      confidenceExplanation: finding.confidenceExplanation,
      processorTrace: finding.processorTrace,
    })),
    auditEvents: [],
  };

  return {
    context,
    output: { report },
  };
}

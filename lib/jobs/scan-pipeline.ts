import { runContextualReviewer } from "@/lib/jobs/processors/contextual-reviewer";
import { runExploitabilityAnalyst } from "@/lib/jobs/processors/exploitability-analyst";
import { runRemediationPlanner } from "@/lib/jobs/processors/remediation-planner";
import { runReportGenerator } from "@/lib/jobs/processors/report-generator";
import { runRepositoryMapper } from "@/lib/jobs/processors/repository-mapper";
import { runStaticRiskScanner } from "@/lib/jobs/processors/static-risk-scanner";
import type { ScanPipelineContext } from "@/lib/jobs/types";
import type { AuditEvent } from "@/lib/security/schemas";
import {
  appendAuditEventIdempotent,
  getScanPipelineInput,
  markScanJobFailed,
  saveScanReport,
  updateScanJobProgress,
  upsertFindingIdempotent,
} from "@/lib/storage/scan-reports";

async function recordAudit(
  jobId: string,
  eventType: string,
  agentName: string,
  inputSummary: string,
  outputSummary: string,
  auditTrail: AuditEvent[],
  metadata?: Record<string, unknown> | null,
) {
  const createdAt = new Date().toISOString();
  const event: AuditEvent = {
    id: `${jobId}:${eventType}:${agentName}`,
    eventType,
    agentName,
    inputSummary,
    outputSummary,
    createdAt,
    metadata: metadata ?? undefined,
  };

  await appendAuditEventIdempotent({
    id: event.id,
    scanJobId: jobId,
    eventType,
    agentName,
    inputSummary,
    outputSummary,
    metadata: metadata ?? null,
    createdAt,
  });

  auditTrail.push(event);
}

export async function runScanPipeline(jobId: string): Promise<void> {
  const input = await getScanPipelineInput(jobId);

  if (!input) {
    throw new Error(`Scan job ${jobId} was not found.`);
  }

  const createdAt = input.job.createdAt;
  const auditTrail: AuditEvent[] = [];

  let context: ScanPipelineContext = {
    jobId,
    repositoryName: input.job.repositoryName,
    sourceType: input.job.sourceType,
    codeSample: input.codeSample,
    filePath: input.filePath,
    files: input.files,
    framework: "Unknown",
    packageManager: "npm",
    scannedPaths: [],
    skippedPaths: ["node_modules", ".next", "coverage"],
    candidateFindings: [],
    confirmedFindings: [],
  };

  try {
    await updateScanJobProgress(jobId, {
      status: "mapping",
      currentStage: "mapping",
      processedFiles: 0,
    });

    const mapped = runRepositoryMapper(context);
    context = mapped.context;

    await recordAudit(
      jobId,
      "repository.mapped",
      "Repository Mapper",
      `Indexed ${context.files.length} file(s) for ${context.repositoryName}.`,
      `Detected ${context.framework} with ${context.scannedPaths.length} scanned path(s).`,
      auditTrail,
    );

    await updateScanJobProgress(jobId, {
      status: "scanning",
      currentStage: "scanning",
      processedFiles: 0,
    });

    const scanned = runStaticRiskScanner(context);
    context = scanned.context;

    for (const finding of context.candidateFindings) {
      await upsertFindingIdempotent(jobId, finding, createdAt);
    }

    await recordAudit(
      jobId,
      "finding.candidate",
      "Static Risk Scanner",
      `Ran ${context.files.length} file(s) through security rules.`,
      `Generated ${context.candidateFindings.length} candidate finding(s).`,
      auditTrail,
      {
        rulesTriggered: context.candidateFindings.map((finding) => finding.ruleId).filter(Boolean),
      },
    );

    await updateScanJobProgress(jobId, {
      status: "reviewing",
      currentStage: "reviewing",
      processedFiles: Math.max(1, Math.floor(context.files.length / 2)),
    });

    const reviewed = runContextualReviewer(context);
    context = reviewed.context;

    for (const finding of context.confirmedFindings) {
      await upsertFindingIdempotent(jobId, finding, createdAt);
    }

    await recordAudit(
      jobId,
      "finding.reviewed",
      "Contextual Reviewer",
      "Reviewed candidate findings for false positives.",
      `Confirmed ${context.confirmedFindings.length} finding(s) for the report.`,
      auditTrail,
      {
        needsReview: context.confirmedFindings.filter((finding) => finding.status === "needs_review")
          .length,
      },
    );

    const exploitability = runExploitabilityAnalyst(context);
    context = exploitability.context;

    for (const finding of context.confirmedFindings) {
      await upsertFindingIdempotent(jobId, finding, createdAt);
    }

    await recordAudit(
      jobId,
      "finding.analyzed",
      "Exploitability Analyst",
      "Assessed impact and severity for confirmed findings.",
      "Updated severity and impact notes where needed.",
      auditTrail,
    );

    const remediation = runRemediationPlanner(context);
    context = remediation.context;

    for (const finding of context.confirmedFindings) {
      await upsertFindingIdempotent(jobId, finding, createdAt);
    }

    await updateScanJobProgress(jobId, {
      status: "reporting",
      currentStage: "reporting",
      processedFiles: context.scannedPaths.length,
    });

    await recordAudit(
      jobId,
      "finding.remediation",
      "Remediation Planner",
      "Prepared remediation guidance for confirmed findings.",
      "Added practical remediation and regression-test guidance.",
      auditTrail,
    );

    const generated = runReportGenerator(context, createdAt);
    const report = {
      ...generated.output.report,
      auditEvents: auditTrail,
    };

    await recordAudit(
      jobId,
      "report.generated",
      "Report Generator",
      "Compiled final scan report with redacted evidence.",
      `Report ready with ${report.findings.length} finding(s).`,
      auditTrail,
      {
        redacted: true,
        processors: [
          "Repository Mapper",
          "Static Risk Scanner",
          "Contextual Reviewer",
          "Exploitability Analyst",
          "Remediation Planner",
          "Report Generator",
        ],
      },
    );

    await saveScanReport({
      ...report,
      auditEvents: auditTrail,
    });

    await updateScanJobProgress(jobId, {
      status: "completed",
      currentStage: "completed",
      processedFiles: report.processedFiles,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scan pipeline failed.";
    await markScanJobFailed(jobId, message);
    await recordAudit(
      jobId,
      "scan.failed",
      "Scan Orchestrator",
      "Pipeline execution failed.",
      message,
      auditTrail,
    );
    throw error;
  }
}

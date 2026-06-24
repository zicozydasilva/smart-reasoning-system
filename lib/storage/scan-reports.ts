import { asc, desc, eq } from "drizzle-orm";

import { parsePastedFiles } from "@/lib/security/parse-files";
import { getDb } from "@/lib/db";
import { auditEvents, findings, scanFiles, scanJobs } from "@/lib/db/schema";
import { parseScanReport, type ScanInput, type ScanReport } from "@/lib/jobs/schemas";
import type { PipelineFinding } from "@/lib/jobs/types";
import type { ScanFile } from "@/lib/security/schemas";

export type ScanJobSummary = {
  id: string;
  repositoryName: string;
  sourceType: ScanReport["sourceType"];
  status: ScanReport["status"];
  currentStage: ScanReport["currentStage"];
  totalFiles: number;
  processedFiles: number;
  findingsCount: number;
  createdAt: string;
  errorMessage?: string | null;
};

function mapJobToReport(
  job: typeof scanJobs.$inferSelect,
  jobFindings: (typeof findings.$inferSelect)[],
  events: (typeof auditEvents.$inferSelect)[],
): ScanReport {
  if (!job.summary) {
    throw new Error(`Scan job ${job.id} is missing summary data.`);
  }

  return parseScanReport({
    id: job.id,
    repositoryName: job.repositoryName,
    sourceType: job.sourceType,
    status: job.status,
    currentStage: job.currentStage,
    totalFiles: job.totalFiles,
    processedFiles: job.processedFiles,
    summary: job.summary,
    findings: jobFindings.map((finding) => ({
      id: finding.id,
      filePath: finding.filePath,
      title: finding.title,
      description: finding.description,
      category: finding.category,
      severity: finding.severity,
      confidence: finding.confidence,
      status: finding.status,
      evidence: finding.evidence,
      remediation: finding.remediation,
      ruleId: finding.ruleId ?? undefined,
      confidenceExplanation: finding.confidenceExplanation ?? undefined,
      processorTrace: finding.processorTrace ?? undefined,
    })),
    auditEvents: events.map((event) => ({
      id: event.id,
      eventType: event.eventType,
      agentName: event.agentName,
      inputSummary: event.inputSummary,
      outputSummary: event.outputSummary,
      createdAt: event.createdAt,
      metadata: event.metadata ?? undefined,
    })),
    createdAt: job.createdAt,
  });
}

export async function saveScanReport(report: ScanReport, files: ScanFile[] = []): Promise<void> {
  const db = getDb();
  const timestamp = new Date().toISOString();

  await db
    .insert(scanJobs)
    .values({
      id: report.id,
      sourceType: report.sourceType,
      repositoryName: report.repositoryName,
      status: report.status,
      currentStage: report.currentStage,
      totalFiles: report.totalFiles,
      processedFiles: report.processedFiles,
      errorMessage: null,
      summary: report.summary,
      createdAt: report.createdAt,
      updatedAt: timestamp,
    })
    .onConflictDoUpdate({
      target: scanJobs.id,
      set: {
        sourceType: report.sourceType,
        repositoryName: report.repositoryName,
        status: report.status,
        currentStage: report.currentStage,
        totalFiles: report.totalFiles,
        processedFiles: report.processedFiles,
        summary: report.summary,
        updatedAt: timestamp,
      },
    });

  await db.delete(findings).where(eq(findings.scanJobId, report.id));
  await db.delete(auditEvents).where(eq(auditEvents.scanJobId, report.id));
  await db.delete(scanFiles).where(eq(scanFiles.scanJobId, report.id));

  if (report.findings.length > 0) {
    await db.insert(findings).values(
      report.findings.map((finding) => ({
        id: finding.id,
        scanJobId: report.id,
        filePath: finding.filePath,
        title: finding.title,
        description: finding.description,
        category: finding.category,
        severity: finding.severity,
        confidence: finding.confidence,
        status: finding.status,
        evidence: finding.evidence,
        remediation: finding.remediation,
        ruleId: finding.ruleId ?? null,
        confidenceExplanation: finding.confidenceExplanation ?? null,
        processorTrace: finding.processorTrace ?? null,
        createdAt: report.createdAt,
      })),
    );
  }

  if (report.auditEvents.length > 0) {
    await db.insert(auditEvents).values(
      report.auditEvents.map((event) => ({
        id: event.id,
        scanJobId: report.id,
        eventType: event.eventType,
        agentName: event.agentName,
        inputSummary: event.inputSummary,
        outputSummary: event.outputSummary,
        metadata: event.metadata ?? null,
        createdAt: event.createdAt,
      })),
    );
  }

  if (files.length > 0) {
    await db.insert(scanFiles).values(
      files.map((file) => ({
        id: file.id,
        scanJobId: report.id,
        path: file.path,
        language: file.language,
        sizeBytes: file.sizeBytes,
        contentHash: file.contentHash,
        riskTags: file.riskTags,
        summary: file.summary,
        content: "content" in file ? (file as ScanFile & { content?: string }).content ?? null : null,
      })),
    );
  }
}

export async function getScanReport(id: string): Promise<ScanReport | null> {
  const db = getDb();
  const jobRows = await db.select().from(scanJobs).where(eq(scanJobs.id, id)).limit(1);
  const job = jobRows[0];

  if (!job) {
    return null;
  }

  const [jobFindings, events] = await Promise.all([
    db.select().from(findings).where(eq(findings.scanJobId, id)),
    db
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.scanJobId, id))
      .orderBy(asc(auditEvents.createdAt)),
  ]);

  return mapJobToReport(job, jobFindings, events);
}

export async function listScanJobs(limit = 20): Promise<ScanJobSummary[]> {
  const db = getDb();
  const jobs = await db
    .select()
    .from(scanJobs)
    .orderBy(desc(scanJobs.createdAt))
    .limit(limit);

  const summaries = await Promise.all(
    jobs.map(async (job) => {
      const jobFindings = await db
        .select()
        .from(findings)
        .where(eq(findings.scanJobId, job.id));

      return {
        id: job.id,
        repositoryName: job.repositoryName,
        sourceType: job.sourceType,
        status: job.status,
        currentStage: job.currentStage,
        totalFiles: job.totalFiles,
        processedFiles: job.processedFiles,
        findingsCount: jobFindings.length,
        createdAt: job.createdAt,
        errorMessage: job.errorMessage,
      };
    }),
  );

  return summaries;
}

export async function updateScanJobProgress(
  id: string,
  updates: {
    status: ScanReport["status"];
    currentStage: ScanReport["currentStage"];
    processedFiles: number;
    errorMessage?: string | null;
  },
): Promise<void> {
  const db = getDb();

  await db
    .update(scanJobs)
    .set({
      status: updates.status,
      currentStage: updates.currentStage,
      processedFiles: updates.processedFiles,
      errorMessage: updates.errorMessage ?? null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(scanJobs.id, id));
}

export async function createQueuedScanJob(
  input: ScanInput,
  codeSample = "",
): Promise<{ id: string; createdAt: string }> {
  const db = getDb();
  const id = `scan-${Date.now()}`;
  const createdAt = new Date().toISOString();

  const parsedFiles =
    input.files && input.files.length > 0
      ? input.files.map((file) => ({
          path: file.path.replace(/^\.\//, ""),
          content: file.content,
          language: file.path.endsWith(".json") ? "json" : "typescript",
        }))
      : parsePastedFiles(codeSample);

  const files = parsedFiles.length > 0 ? parsedFiles : parsePastedFiles(codeSample);

  await db.insert(scanJobs).values({
    id,
    sourceType: input.sourceType,
    repositoryName: input.repositoryName,
    status: "queued",
    currentStage: "queued",
    totalFiles: files.length,
    processedFiles: 0,
    errorMessage: null,
    summary: null,
    createdAt,
    updatedAt: createdAt,
  });

  for (const [index, file] of files.entries()) {
    await db.insert(scanFiles).values({
      id: `${id}-file-${index + 1}`,
      scanJobId: id,
      path: file.path,
      language: file.language,
      sizeBytes: file.content.length,
      contentHash: `${file.content.length}`,
      riskTags: [],
      summary: file.content.slice(0, 160),
      content: file.content,
    });
  }

  return { id, createdAt };
}

export async function getScanPipelineInput(jobId: string) {
  const db = getDb();
  const jobRows = await db.select().from(scanJobs).where(eq(scanJobs.id, jobId)).limit(1);
  const job = jobRows[0];

  if (!job) {
    return null;
  }

  const fileRows = await db
    .select()
    .from(scanFiles)
    .where(eq(scanFiles.scanJobId, jobId))
    .orderBy(asc(scanFiles.path));

  const files = fileRows.map((file) => ({
    path: file.path,
    content: file.content ?? "",
    language: file.language,
  }));

  const primaryFile = files[0];

  return {
    job,
    files,
    codeSample: files.map((file) => file.content).join("\n\n"),
    filePath: primaryFile?.path ?? "pasted-sample.ts",
  };
}

export async function getScanJobStatus(jobId: string): Promise<ScanJobSummary | null> {
  const db = getDb();
  const jobRows = await db.select().from(scanJobs).where(eq(scanJobs.id, jobId)).limit(1);
  const job = jobRows[0];

  if (!job) {
    return null;
  }

  const jobFindings = await db.select().from(findings).where(eq(findings.scanJobId, jobId));

  return {
    id: job.id,
    repositoryName: job.repositoryName,
    sourceType: job.sourceType,
    status: job.status,
    currentStage: job.currentStage,
    totalFiles: job.totalFiles,
    processedFiles: job.processedFiles,
    findingsCount: jobFindings.length,
    createdAt: job.createdAt,
    errorMessage: job.errorMessage,
  };
}

export async function appendAuditEventIdempotent(event: {
  id: string;
  scanJobId: string;
  eventType: string;
  agentName: string;
  inputSummary: string;
  outputSummary: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}) {
  const db = getDb();

  await db
    .insert(auditEvents)
    .values({
      id: event.id,
      scanJobId: event.scanJobId,
      eventType: event.eventType,
      agentName: event.agentName,
      inputSummary: event.inputSummary,
      outputSummary: event.outputSummary,
      metadata: event.metadata ?? null,
      createdAt: event.createdAt,
    })
    .onConflictDoNothing();
}

export async function upsertFindingIdempotent(
  scanJobId: string,
  finding: PipelineFinding,
  createdAt: string,
) {
  const db = getDb();
  const findingId = finding.idempotencyKey;

  await db
    .insert(findings)
    .values({
      id: findingId,
      scanJobId,
      filePath: finding.filePath,
      title: finding.title,
      description: finding.description,
      category: finding.category,
      severity: finding.severity,
      confidence: finding.confidence,
      status: finding.status,
      evidence: finding.evidence,
      remediation: finding.remediation,
      ruleId: finding.ruleId ?? null,
      confidenceExplanation: finding.confidenceExplanation ?? null,
      processorTrace: finding.processorTrace ?? null,
      createdAt,
    })
    .onConflictDoUpdate({
      target: findings.id,
      set: {
        description: finding.description,
        severity: finding.severity,
        confidence: finding.confidence,
        status: finding.status,
        evidence: finding.evidence,
        remediation: finding.remediation,
        ruleId: finding.ruleId ?? null,
        confidenceExplanation: finding.confidenceExplanation ?? null,
        processorTrace: finding.processorTrace ?? null,
      },
    });
}

export async function updateFindingStatus(
  scanJobId: string,
  findingId: string,
  status: PipelineFinding["status"],
): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .update(findings)
    .set({ status })
    .where(eq(findings.id, findingId))
    .returning({ id: findings.id, scanJobId: findings.scanJobId });

  const updated = rows[0];
  return Boolean(updated && updated.scanJobId === scanJobId);
}

export async function appendFindingReviewAudit(
  scanJobId: string,
  findingId: string,
  status: PipelineFinding["status"],
) {
  const createdAt = new Date().toISOString();
  const eventId = `${scanJobId}:finding.reviewed:${findingId}:${createdAt}`;

  await appendAuditEventIdempotent({
    id: eventId,
    scanJobId,
    eventType: "finding.reviewed",
    agentName: "Human Reviewer",
    inputSummary: `Reviewer updated finding ${findingId}.`,
    outputSummary: `Finding marked as ${status}.`,
    metadata: { findingId, status, source: "human" },
    createdAt,
  });
}

export async function markScanJobFailed(jobId: string, errorMessage: string) {
  await updateScanJobProgress(jobId, {
    status: "failed",
    currentStage: "failed",
    processedFiles: 0,
    errorMessage,
  });
}

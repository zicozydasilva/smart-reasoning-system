import { z } from "zod";

import { parseWithSchema } from "@/lib/validation/parse";

export const severitySchema = z.enum(["critical", "high", "medium", "low", "info"]);
export const confidenceSchema = z.enum(["high", "medium", "low"]);
export const findingStatusSchema = z.enum([
  "open",
  "needs_review",
  "false_positive",
  "fixed",
]);

export const findingSchema = z.object({
  id: z.string().min(1),
  filePath: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.string().min(1),
  severity: severitySchema,
  confidence: confidenceSchema,
  status: findingStatusSchema,
  evidence: z.string().min(1),
  remediation: z.string().min(1),
  ruleId: z.string().min(1).optional(),
  confidenceExplanation: z.string().min(1).optional(),
  processorTrace: z.array(z.string()).optional(),
});

export const auditEventSchema = z.object({
  id: z.string().min(1),
  eventType: z.string().min(1),
  agentName: z.string().min(1),
  inputSummary: z.string().min(1),
  outputSummary: z.string().min(1),
  createdAt: z.string().datetime(),
  metadata: z.record(z.unknown()).optional(),
});

export const findingStatusUpdateSchema = z.object({
  status: findingStatusSchema,
  approved: z.boolean().optional(),
});

export const scanFileSchema = z.object({
  id: z.string().min(1),
  scanJobId: z.string().min(1),
  path: z.string().min(1),
  language: z.string().min(1),
  sizeBytes: z.number().int().nonnegative(),
  contentHash: z.string().min(1),
  riskTags: z.array(z.string()),
  summary: z.string().min(1),
});

export type Severity = z.infer<typeof severitySchema>;
export type Confidence = z.infer<typeof confidenceSchema>;
export type FindingStatus = z.infer<typeof findingStatusSchema>;
export type Finding = z.infer<typeof findingSchema>;
export type AuditEvent = z.infer<typeof auditEventSchema>;
export type ScanFile = z.infer<typeof scanFileSchema>;

export function parseFinding(value: unknown): Finding {
  return parseWithSchema(findingSchema, value, "finding");
}

export function parseAuditEvent(value: unknown): AuditEvent {
  return parseWithSchema(auditEventSchema, value, "audit event");
}

export type FindingStatusUpdate = z.infer<typeof findingStatusUpdateSchema>;

export function parseFindingStatusUpdate(value: unknown): FindingStatusUpdate {
  return parseWithSchema(findingStatusUpdateSchema, value, "finding status update");
}

export function parseScanFile(value: unknown): ScanFile {
  return parseWithSchema(scanFileSchema, value, "scan file");
}

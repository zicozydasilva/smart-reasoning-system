import { z } from "zod";

import { auditEventSchema, findingSchema, scanFileSchema } from "@/lib/security/schemas";
import { parseWithSchema } from "@/lib/validation/parse";

export const scanSourceTypeSchema = z.enum(["paste", "upload", "github"]);

export const scanStageSchema = z.enum([
  "queued",
  "mapping",
  "scanning",
  "reviewing",
  "reporting",
  "completed",
  "failed",
]);

const scanJobBaseSchema = z.object({
  id: z.string().min(1),
  sourceType: scanSourceTypeSchema,
  repositoryName: z.string().min(1),
  status: scanStageSchema,
  currentStage: scanStageSchema,
  totalFiles: z.number().int().nonnegative(),
  processedFiles: z.number().int().nonnegative(),
  errorMessage: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const scanJobSchema = scanJobBaseSchema.refine((job) => job.processedFiles <= job.totalFiles, {
  message: "processedFiles cannot exceed totalFiles",
  path: ["processedFiles"],
});

export const scanSummarySchema = z.object({
  framework: z.string().min(1),
  packageManager: z.string().min(1),
  scannedPaths: z.array(z.string()).min(1),
  skippedPaths: z.array(z.string()),
  riskOverview: z.string().min(1),
});

const scanReportBaseSchema = z.object({
  id: z.string().min(1),
  repositoryName: z.string().min(1),
  sourceType: scanSourceTypeSchema,
  status: scanStageSchema,
  currentStage: scanStageSchema,
  totalFiles: z.number().int().nonnegative(),
  processedFiles: z.number().int().nonnegative(),
  summary: scanSummarySchema,
  findings: z.array(findingSchema),
  auditEvents: z.array(auditEventSchema).min(1),
  createdAt: z.string().datetime(),
});

export const scanReportSchema = scanReportBaseSchema.refine(
  (report) => report.processedFiles <= report.totalFiles,
  {
    message: "processedFiles cannot exceed totalFiles",
    path: ["processedFiles"],
  },
);

export const scanJobWithFilesSchema = scanJobBaseSchema
  .extend({
    files: z.array(scanFileSchema),
  })
  .refine((job) => job.processedFiles <= job.totalFiles, {
    message: "processedFiles cannot exceed totalFiles",
    path: ["processedFiles"],
  });

export const scanInputSchema = z
  .object({
    repositoryName: z.string().trim().min(1, "Repository name is required."),
    codeSample: z.string().trim().optional(),
    files: z
      .array(
        z.object({
          path: z.string().trim().min(1),
          content: z.string().trim().min(1),
        }),
      )
      .optional(),
    sourceType: scanSourceTypeSchema,
  })
  .refine(
    (value) => {
      const sampleLength = value.codeSample?.trim().length ?? 0;
      const fileCount = value.files?.length ?? 0;
      return sampleLength >= 20 || fileCount > 0;
    },
    {
      message: "Provide a code sample (20+ chars) or at least one uploaded file.",
      path: ["codeSample"],
    },
  );

export type ScanSourceType = z.infer<typeof scanSourceTypeSchema>;
export type ScanStage = z.infer<typeof scanStageSchema>;
export type ScanJob = z.infer<typeof scanJobSchema>;
export type ScanSummary = z.infer<typeof scanSummarySchema>;
export type ScanReport = z.infer<typeof scanReportSchema>;
export type ScanJobWithFiles = z.infer<typeof scanJobWithFilesSchema>;
export type ScanInput = z.infer<typeof scanInputSchema>;

export function parseScanJob(value: unknown): ScanJob {
  return parseWithSchema(scanJobSchema, value, "scan job");
}

export function parseScanReport(value: unknown): ScanReport {
  return parseWithSchema(scanReportSchema, value, "scan report");
}

export function parseScanInput(value: unknown): ScanInput {
  return parseWithSchema(scanInputSchema, value, "scan input");
}

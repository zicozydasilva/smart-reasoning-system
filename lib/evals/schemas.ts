import { z } from "zod";

import { parseWithSchema } from "@/lib/validation/parse";

export const evalCaseKindSchema = z.enum(["vulnerable", "safe", "suspicious"]);

export const expectedFindingSchema = z.object({
  ruleId: z.string().min(1),
  filePath: z.string().min(1).optional(),
  status: z.enum(["open", "needs_review", "false_positive", "fixed"]).optional(),
});

export const evalCaseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  kind: evalCaseKindSchema,
  repositoryName: z.string().min(1),
  codeSample: z.string().min(1),
  expected: z.array(expectedFindingSchema),
});

export const evalCaseResultSchema = z.object({
  caseId: z.string().min(1),
  caseName: z.string().min(1),
  kind: evalCaseKindSchema,
  truePositives: z.array(expectedFindingSchema),
  falsePositives: z.array(
    z.object({
      ruleId: z.string().min(1),
      filePath: z.string().min(1),
      title: z.string().min(1),
      confidence: z.string().min(1),
    }),
  ),
  falseNegatives: z.array(expectedFindingSchema),
  passed: z.boolean(),
});

export const evalMetricsSchema = z.object({
  truePositives: z.number().int().nonnegative(),
  falsePositives: z.number().int().nonnegative(),
  falseNegatives: z.number().int().nonnegative(),
  precision: z.number().min(0).max(1),
  recall: z.number().min(0).max(1),
  f1Score: z.number().min(0).max(1),
  baselineScore: z.number().min(0).max(100),
});

export const evalRunSchema = z.object({
  id: z.string().min(1),
  scannerVersion: z.string().min(1),
  promptVersion: z.string().min(1),
  metrics: evalMetricsSchema,
  caseResults: z.array(evalCaseResultSchema).min(1),
  createdAt: z.string().datetime(),
});

export type EvalCaseKind = z.infer<typeof evalCaseKindSchema>;
export type ExpectedFinding = z.infer<typeof expectedFindingSchema>;
export type EvalCase = z.infer<typeof evalCaseSchema>;
export type EvalCaseResult = z.infer<typeof evalCaseResultSchema>;
export type EvalMetrics = z.infer<typeof evalMetricsSchema>;
export type EvalRun = z.infer<typeof evalRunSchema>;

export function parseEvalRun(value: unknown): EvalRun {
  return parseWithSchema(evalRunSchema, value, "eval run");
}

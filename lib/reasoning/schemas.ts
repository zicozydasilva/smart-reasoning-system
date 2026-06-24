import { z } from "zod";

import { parseWithSchema } from "@/lib/validation/parse";

export const reasoningModeSchema = z.enum([
  "general",
  "technical",
  "decision",
  "learning",
  "security",
]);

export const confidenceLevelSchema = z.enum(["high", "medium", "low"]);

export const problemIntakeSchema = z.object({
  restatedProblem: z.string().min(1),
  domain: z.string().min(1),
  userIntent: z.string().min(1),
  constraints: z.array(z.string()),
  missingInformation: z.array(z.string()),
  assumptions: z.array(z.string()),
});

export const subproblemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  whyItMatters: z.string().min(1),
  dependsOn: z.array(z.string()),
});

export const decompositionPlanSchema = z.object({
  subproblems: z.array(subproblemSchema).min(1),
});

export const subAnswerSchema = z.object({
  subproblemId: z.string().min(1),
  answer: z.string().min(1),
  reasoningSummary: z.string().min(1),
  confidence: confidenceLevelSchema,
  uncertainty: z.array(z.string()),
});

export const critiqueSchema = z.object({
  gaps: z.array(z.string()),
  contradictions: z.array(z.string()),
  weakClaims: z.array(z.string()),
  corrections: z.array(z.string()),
  qualityScore: z.number().int().min(0).max(100),
});

export const finalAnswerSchema = z.object({
  directAnswer: z.string().min(1),
  steps: z.array(z.string()).min(1),
  caveats: z.array(z.string()),
  nextSteps: z.array(z.string()).min(1),
  followUpQuestions: z.array(z.string()),
});

export const reasoningRunSchema = z.object({
  id: z.string().min(1),
  input: z.string().min(1),
  mode: reasoningModeSchema,
  intake: problemIntakeSchema,
  plan: decompositionPlanSchema,
  subAnswers: z.array(subAnswerSchema).min(1),
  critique: critiqueSchema,
  finalAnswer: finalAnswerSchema,
  createdAt: z.string().datetime(),
});

export const reasoningRunInputSchema = z.object({
  input: z.string().trim().min(10, "Problem must be at least 10 characters."),
  mode: reasoningModeSchema,
});

export type ReasoningMode = z.infer<typeof reasoningModeSchema>;
export type ProblemIntake = z.infer<typeof problemIntakeSchema>;
export type Subproblem = z.infer<typeof subproblemSchema>;
export type DecompositionPlan = z.infer<typeof decompositionPlanSchema>;
export type SubAnswer = z.infer<typeof subAnswerSchema>;
export type Critique = z.infer<typeof critiqueSchema>;
export type FinalAnswer = z.infer<typeof finalAnswerSchema>;
export type ReasoningRun = z.infer<typeof reasoningRunSchema>;
export type ReasoningRunInput = z.infer<typeof reasoningRunInputSchema>;

export function parseReasoningRun(value: unknown): ReasoningRun {
  return parseWithSchema(reasoningRunSchema, value, "reasoning run");
}

export function parseReasoningRunInput(value: unknown): ReasoningRunInput {
  return parseWithSchema(reasoningRunInputSchema, value, "reasoning input");
}

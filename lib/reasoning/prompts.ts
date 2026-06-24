import type { ReasoningMode } from "@/lib/reasoning/schemas";

const modeGuidance: Record<ReasoningMode, string> = {
  general:
    "Focus on broad reasoning, planning, and practical explanations suitable for general problem solving.",
  technical:
    "Focus on debugging steps, likely root causes, and technical trade-offs. Prefer actionable diagnostics.",
  decision:
    "Focus on comparing options, trade-offs, risks, and a recommendation with clear decision criteria.",
  learning:
    "Focus on teaching concepts clearly for a learner. Use simple language and progressive explanation.",
  security:
    "Focus on risks, threat assumptions, validation steps, and defensive recommendations. Do not provide exploit instructions.",
};

export function getModeGuidance(mode: ReasoningMode): string {
  return modeGuidance[mode];
}

export function buildIntakePrompt(input: string, mode: ReasoningMode): string {
  return [
    "Analyze the user problem and return structured intake data.",
    `Reasoning mode: ${mode}`,
    `Mode guidance: ${getModeGuidance(mode)}`,
    "Label assumptions clearly. Do not invent facts.",
    "",
    "User problem:",
    input,
  ].join("\n");
}

export function buildDecompositionPrompt(
  input: string,
  mode: ReasoningMode,
  intakeJson: string,
): string {
  return [
    "Break the problem into 3 to 5 ordered subproblems.",
    "Each subproblem must be specific, answerable, and useful for reaching a final answer.",
    `Reasoning mode: ${mode}`,
    "",
    "Original problem:",
    input,
    "",
    "Structured intake:",
    intakeJson,
  ].join("\n");
}

export function buildSolverPrompt(
  input: string,
  mode: ReasoningMode,
  intakeJson: string,
  subproblemJson: string,
): string {
  return [
    "Solve exactly one subproblem.",
    "Return a focused answer, concise reasoning summary, confidence level, and any uncertainty.",
    `Reasoning mode: ${mode}`,
    "",
    "Original problem:",
    input,
    "",
    "Structured intake:",
    intakeJson,
    "",
    "Subproblem to solve:",
    subproblemJson,
  ].join("\n");
}

export function buildCritiquePrompt(
  input: string,
  mode: ReasoningMode,
  intakeJson: string,
  planJson: string,
  subAnswersJson: string,
): string {
  return [
    "Review the draft reasoning before presenting a final answer.",
    "Identify gaps, contradictions, weak claims, and corrections.",
    "Provide an overall quality score from 0 to 100.",
    `Reasoning mode: ${mode}`,
    "",
    "Original problem:",
    input,
    "",
    "Intake:",
    intakeJson,
    "",
    "Plan:",
    planJson,
    "",
    "Subproblem answers:",
    subAnswersJson,
  ].join("\n");
}

export function buildSynthesisPrompt(
  input: string,
  mode: ReasoningMode,
  intakeJson: string,
  planJson: string,
  subAnswersJson: string,
  critiqueJson: string,
): string {
  return [
    "Produce the final user-facing answer using the prior stages.",
    "Be direct, practical, and understandable without requiring the user to read internal logs.",
    "Include caveats and useful next steps.",
    `Reasoning mode: ${mode}`,
    "",
    "Original problem:",
    input,
    "",
    "Intake:",
    intakeJson,
    "",
    "Plan:",
    planJson,
    "",
    "Subproblem answers:",
    subAnswersJson,
    "",
    "Critique:",
    critiqueJson,
  ].join("\n");
}

export const schemaDescriptions = {
  intake:
    "Return JSON with restatedProblem, domain, userIntent, constraints, missingInformation, assumptions.",
  decomposition:
    "Return JSON with subproblems array. Each item needs id, title, description, whyItMatters, dependsOn.",
  solver:
    "Return JSON with subproblemId, answer, reasoningSummary, confidence (high|medium|low), uncertainty.",
  critique:
    "Return JSON with gaps, contradictions, weakClaims, corrections, qualityScore (0-100).",
  synthesis:
    "Return JSON with directAnswer, steps, caveats, nextSteps, followUpQuestions.",
};

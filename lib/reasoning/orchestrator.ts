import { getLlmProvider } from "@/lib/llm/provider";
import { getPromptVersion } from "@/lib/llm/prompts";
import { completeStructured } from "@/lib/llm/structured";
import {
  buildCritiquePrompt,
  buildDecompositionPrompt,
  buildIntakePrompt,
  buildSolverPrompt,
  buildSynthesisPrompt,
  schemaDescriptions,
} from "@/lib/reasoning/prompts";
import {
  critiqueSchema,
  decompositionPlanSchema,
  finalAnswerSchema,
  parseReasoningRun,
  problemIntakeSchema,
  subAnswerSchema,
  type ReasoningRun,
  type ReasoningRunInput,
  type Subproblem,
} from "@/lib/reasoning/schemas";
import { saveReasoningRun } from "@/lib/storage/reasoning-runs";
import { parseWithSchema } from "@/lib/validation/parse";

async function solveSubproblem(
  input: string,
  mode: ReasoningRunInput["mode"],
  intakeJson: string,
  subproblem: Subproblem,
) {
  const provider = getLlmProvider();

  const result = await completeStructured(provider, {
    schemaLabel: "SubAnswer",
    schemaDescription: schemaDescriptions.solver,
    promptVersion: getPromptVersion("reasoningSolver"),
    messages: [
      {
        role: "user",
        content: buildSolverPrompt(input, mode, intakeJson, JSON.stringify(subproblem, null, 2)),
      },
    ],
    parse: (value) => {
      const parsed = parseWithSchema(subAnswerSchema, value, "subproblem answer");

      if (parsed.subproblemId !== subproblem.id) {
        return {
          ...parsed,
          subproblemId: subproblem.id,
        };
      }

      return parsed;
    },
  });

  return result.data;
}

export async function runReasoningPipeline(input: ReasoningRunInput): Promise<ReasoningRun> {
  const provider = getLlmProvider();

  const intakeResult = await completeStructured(provider, {
    schemaLabel: "ProblemIntake",
    schemaDescription: schemaDescriptions.intake,
    promptVersion: getPromptVersion("reasoningIntake"),
    messages: [
      {
        role: "user",
        content: buildIntakePrompt(input.input, input.mode),
      },
    ],
    parse: (value) => parseWithSchema(problemIntakeSchema, value, "problem intake"),
  });

  const intakeJson = JSON.stringify(intakeResult.data, null, 2);

  const planResult = await completeStructured(provider, {
    schemaLabel: "DecompositionPlan",
    schemaDescription: schemaDescriptions.decomposition,
    promptVersion: getPromptVersion("reasoningDecomposition"),
    messages: [
      {
        role: "user",
        content: buildDecompositionPrompt(input.input, input.mode, intakeJson),
      },
    ],
    parse: (value) => parseWithSchema(decompositionPlanSchema, value, "decomposition plan"),
  });

  const planJson = JSON.stringify(planResult.data, null, 2);

  const subAnswers = await Promise.all(
    planResult.data.subproblems.map((subproblem) =>
      solveSubproblem(input.input, input.mode, intakeJson, subproblem),
    ),
  );

  const subAnswersJson = JSON.stringify(subAnswers, null, 2);

  const critiqueResult = await completeStructured(provider, {
    schemaLabel: "Critique",
    schemaDescription: schemaDescriptions.critique,
    promptVersion: getPromptVersion("reasoningCritique"),
    messages: [
      {
        role: "user",
        content: buildCritiquePrompt(
          input.input,
          input.mode,
          intakeJson,
          planJson,
          subAnswersJson,
        ),
      },
    ],
    parse: (value) => parseWithSchema(critiqueSchema, value, "critique"),
  });

  const critiqueJson = JSON.stringify(critiqueResult.data, null, 2);

  const finalAnswerResult = await completeStructured(provider, {
    schemaLabel: "FinalAnswer",
    schemaDescription: schemaDescriptions.synthesis,
    promptVersion: getPromptVersion("reasoningSynthesis"),
    messages: [
      {
        role: "user",
        content: buildSynthesisPrompt(
          input.input,
          input.mode,
          intakeJson,
          planJson,
          subAnswersJson,
          critiqueJson,
        ),
      },
    ],
    parse: (value) => parseWithSchema(finalAnswerSchema, value, "final answer"),
  });

  const run = parseReasoningRun({
    id: `reason-${Date.now()}`,
    input: input.input,
    mode: input.mode,
    intake: intakeResult.data,
    plan: planResult.data,
    subAnswers,
    critique: critiqueResult.data,
    finalAnswer: finalAnswerResult.data,
    createdAt: new Date().toISOString(),
  });

  await saveReasoningRun(run);
  return run;
}

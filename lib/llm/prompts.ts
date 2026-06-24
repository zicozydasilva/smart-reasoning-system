export const PROMPT_VERSIONS = {
  testEcho: "test-echo-v1",
  reasoningIntake: "reasoning-intake-v1",
  reasoningDecomposition: "reasoning-decomposition-v1",
  reasoningSolver: "reasoning-solver-v1",
  reasoningCritique: "reasoning-critique-v1",
  reasoningSynthesis: "reasoning-synthesis-v1",
} as const;

export type PromptVersionKey = keyof typeof PROMPT_VERSIONS;

export function getPromptVersion(key: PromptVersionKey): string {
  return PROMPT_VERSIONS[key];
}

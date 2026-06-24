import { safeParseWithSchema } from "@/lib/validation/parse";
import { reasoningRunInputSchema } from "@/lib/reasoning/schemas";
import { scanInputSchema } from "@/lib/jobs/schemas";

export function validateReasoningInput(input: string, mode: string) {
  return safeParseWithSchema(reasoningRunInputSchema, { input, mode });
}

export function validateScanInput(repositoryName: string, codeSample: string) {
  return safeParseWithSchema(scanInputSchema, {
    repositoryName,
    codeSample,
    sourceType: "paste",
  });
}

import type { LlmProvider } from "@/lib/llm/provider";
import type {
  LlmCompletionRequest,
  LlmCompletionResponse,
  StructuredCompletionRequest,
  StructuredCompletionResponse,
} from "@/lib/llm/types";
import { LlmError } from "@/lib/llm/errors";

function extractJsonBlock(content: string): string {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start !== -1 && end !== -1 && end > start) {
    return content.slice(start, end + 1);
  }

  return content.trim();
}

export async function completeStructured<T>(
  provider: LlmProvider,
  request: StructuredCompletionRequest<T>,
): Promise<StructuredCompletionResponse<T>> {
  const response = await provider.complete({
    ...request,
    responseFormat: "json",
    messages: [
      {
        role: "system",
        content: [
          "You are a structured data generator.",
          "Return valid JSON only. Do not include markdown or commentary.",
          `Schema label: ${request.schemaLabel}`,
          `Schema description: ${request.schemaDescription}`,
        ].join("\n"),
      },
      ...request.messages,
    ],
  });

  let parsed: unknown;

  try {
    parsed = JSON.parse(extractJsonBlock(response.content));
  } catch {
    throw new LlmError({
      message: "LLM response was not valid JSON.",
      code: "LLM_INVALID_JSON",
      retryable: true,
      details: [response.content.slice(0, 500)],
    });
  }

  try {
    const data = request.parse(parsed);
    return {
      data,
      model: response.model,
      provider: response.provider,
      promptVersion: response.promptVersion,
      usage: response.usage,
      rawContent: response.content,
    };
  } catch (error) {
    throw new LlmError({
      message: "LLM JSON did not match the expected schema.",
      code: "LLM_SCHEMA_MISMATCH",
      retryable: true,
      details: error instanceof Error ? [error.message] : undefined,
    });
  }
}

export async function completeText(
  provider: LlmProvider,
  request: LlmCompletionRequest,
): Promise<LlmCompletionResponse> {
  return provider.complete(request);
}

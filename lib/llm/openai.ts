import { env } from "@/lib/env";
import { LlmError } from "@/lib/llm/errors";
import { withRetry } from "@/lib/llm/retry";
import type { LlmCompletionRequest, LlmCompletionResponse } from "@/lib/llm/types";

type OpenAiChatResponse = {
  model?: string;
  choices?: Array<{
    message?: {
      content?: string | Array<{ type: string; text?: string }>;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
};

function getMessageContent(
  content: string | Array<{ type: string; text?: string }> | undefined,
): string {
  if (!content) return "";
  if (typeof content === "string") return content;

  return content
    .map((part) => (part.type === "text" ? part.text ?? "" : ""))
    .join("")
    .trim();
}

export class OpenAiProvider {
  readonly name = "openai";

  async complete(request: LlmCompletionRequest): Promise<LlmCompletionResponse> {
    if (!env.OPENAI_API_KEY) {
      throw new LlmError({
        message: "OPENAI_API_KEY is not configured.",
        code: "LLM_MISSING_API_KEY",
        status: 503,
        retryable: false,
      });
    }

    return withRetry(
      async (_attempt, signal) => {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.OPENAI_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: request.model ?? env.LLM_MODEL,
            temperature: request.temperature ?? 0.2,
            messages: request.messages,
            response_format:
              request.responseFormat === "json" ? { type: "json_object" } : undefined,
          }),
          signal,
        });

        const payload = (await response.json()) as OpenAiChatResponse;

        if (!response.ok) {
          throw new LlmError({
            message: payload.error?.message ?? "OpenAI request failed.",
            code: payload.error?.code ?? "LLM_PROVIDER_ERROR",
            status: response.status,
            retryable: response.status === 429 || response.status >= 500,
          });
        }

        const content = getMessageContent(payload.choices?.[0]?.message?.content);

        if (!content) {
          throw new LlmError({
            message: "OpenAI returned an empty response.",
            code: "LLM_EMPTY_RESPONSE",
            retryable: true,
          });
        }

        return {
          content,
          model: payload.model ?? request.model ?? env.LLM_MODEL,
          provider: this.name,
          promptVersion: request.promptVersion,
          usage: payload.usage
            ? {
                inputTokens: payload.usage.prompt_tokens ?? 0,
                outputTokens: payload.usage.completion_tokens ?? 0,
                totalTokens: payload.usage.total_tokens ?? 0,
              }
            : undefined,
        };
      },
      {
        maxAttempts: env.LLM_MAX_RETRIES + 1,
        baseDelayMs: env.LLM_RETRY_DELAY_MS,
        timeoutMs: env.LLM_TIMEOUT_MS,
        label: "OpenAI completion",
      },
    );
  }
}

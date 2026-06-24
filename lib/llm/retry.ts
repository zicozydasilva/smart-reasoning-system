import { LlmError } from "@/lib/llm/errors";

type RetryOptions = {
  maxAttempts: number;
  baseDelayMs: number;
  timeoutMs: number;
  label: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(error: unknown): boolean {
  if (error instanceof LlmError) {
    return error.retryable;
  }

  return false;
}

export async function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  label: string,
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await operation(controller.signal);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new LlmError({
        message: `${label} timed out after ${timeoutMs}ms.`,
        code: "LLM_TIMEOUT",
        retryable: true,
      });
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function withRetry<T>(
  operation: (attempt: number, signal: AbortSignal) => Promise<T>,
  options: RetryOptions,
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= options.maxAttempts; attempt += 1) {
    try {
      return await withTimeout(
        (signal) => operation(attempt, signal),
        options.timeoutMs,
        options.label,
      );
    } catch (error) {
      lastError = error;
      const shouldRetry = attempt < options.maxAttempts && isRetryableError(error);

      if (!shouldRetry) {
        throw error;
      }

      await sleep(options.baseDelayMs * attempt);
    }
  }

  throw lastError;
}

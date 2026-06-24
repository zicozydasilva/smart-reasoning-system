export class LlmError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly retryable: boolean;
  readonly details?: string[];

  constructor(options: {
    message: string;
    code: string;
    status?: number;
    retryable?: boolean;
    details?: string[];
  }) {
    super(options.message);
    this.name = "LlmError";
    this.code = options.code;
    this.status = options.status;
    this.retryable = options.retryable ?? false;
    this.details = options.details;
  }
}

export function isLlmError(error: unknown): error is LlmError {
  return error instanceof LlmError;
}

export function toLlmErrorResponse(error: unknown) {
  if (isLlmError(error)) {
    return {
      error: error.message,
      code: error.code,
      status: error.status ?? 500,
      retryable: error.retryable,
      details: error.details,
    };
  }

  return {
    error: "Unexpected LLM provider error.",
    code: "LLM_UNKNOWN_ERROR",
    status: 500,
    retryable: false,
  };
}

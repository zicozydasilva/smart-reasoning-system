export type LlmRole = "system" | "user" | "assistant";

export type LlmMessage = {
  role: LlmRole;
  content: string;
};

export type LlmResponseFormat = "text" | "json";

export type LlmCompletionRequest = {
  messages: LlmMessage[];
  model?: string;
  temperature?: number;
  responseFormat?: LlmResponseFormat;
  promptVersion?: string;
};

export type LlmUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
};

export type LlmCompletionResponse = {
  content: string;
  model: string;
  provider: string;
  promptVersion?: string;
  usage?: LlmUsage;
};

export type StructuredCompletionRequest<T> = LlmCompletionRequest & {
  schemaLabel: string;
  schemaDescription: string;
  parse: (value: unknown) => T;
};

export type StructuredCompletionResponse<T> = {
  data: T;
  model: string;
  provider: string;
  promptVersion?: string;
  usage?: LlmUsage;
  rawContent: string;
};

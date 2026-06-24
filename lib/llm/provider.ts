import { OpenAiProvider } from "@/lib/llm/openai";
import type { LlmCompletionRequest, LlmCompletionResponse } from "@/lib/llm/types";

export interface LlmProvider {
  readonly name: string;
  complete(request: LlmCompletionRequest): Promise<LlmCompletionResponse>;
}

let cachedProvider: LlmProvider | null = null;

export function getLlmProvider(): LlmProvider {
  if (!cachedProvider) {
    cachedProvider = new OpenAiProvider();
  }

  return cachedProvider;
}

export function resetLlmProviderForTests() {
  cachedProvider = null;
}

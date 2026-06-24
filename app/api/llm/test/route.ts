import { NextResponse } from "next/server";
import { z } from "zod";

import { hasLlmApiKey } from "@/lib/env";
import { toLlmErrorResponse } from "@/lib/llm/errors";
import { getPromptVersion } from "@/lib/llm/prompts";
import { getLlmProvider } from "@/lib/llm/provider";
import { completeStructured } from "@/lib/llm/structured";
import { parseWithSchema } from "@/lib/validation/parse";

const requestSchema = z.object({
  prompt: z.string().trim().min(3).max(1000),
});

const responseSchema = z.object({
  echo: z.string(),
  tone: z.enum(["direct", "friendly", "technical"]),
  confidence: z.number().min(0).max(1),
  summary: z.string(),
});

export async function GET() {
  return NextResponse.json({
    ok: true,
    configured: hasLlmApiKey(),
    message: 'Send POST { "prompt": "your question" } to test the LLM provider.',
    promptVersion: getPromptVersion("testEcho"),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { prompt } = parseWithSchema(requestSchema, body, "LLM test request");
    const provider = getLlmProvider();

    const result = await completeStructured(provider, {
      schemaLabel: "TestEcho",
      schemaDescription:
        "Return JSON with echo (string), tone (direct|friendly|technical), confidence (0-1), and summary (string).",
      promptVersion: getPromptVersion("testEcho"),
      messages: [
        {
          role: "user",
          content: `Analyze this prompt and respond in the required JSON schema: ${prompt}`,
        },
      ],
      parse: (value) => parseWithSchema(responseSchema, value, "LLM test response"),
    });

    return NextResponse.json({
      ok: true,
      data: result.data,
      meta: {
        provider: result.provider,
        model: result.model,
        promptVersion: result.promptVersion,
        usage: result.usage,
      },
    });
  } catch (error) {
    const llmError = toLlmErrorResponse(error);
    return NextResponse.json(
      {
        ok: false,
        error: llmError.error,
        code: llmError.code,
        retryable: llmError.retryable,
        details: llmError.details,
      },
      { status: llmError.status },
    );
  }
}

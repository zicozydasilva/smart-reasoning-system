import { NextResponse } from "next/server";

import { toLlmErrorResponse } from "@/lib/llm/errors";
import { runReasoningPipeline } from "@/lib/reasoning/orchestrator";
import { parseReasoningRunInput } from "@/lib/reasoning/schemas";
import { listReasoningRuns } from "@/lib/storage/reasoning-runs";
import { ValidationError } from "@/lib/validation/parse";

export async function GET() {
  const runs = await listReasoningRuns(10);

  return NextResponse.json({
    ok: true,
    runs: runs.map((run) => ({
      id: run.id,
      input: run.input,
      mode: run.mode,
      createdAt: run.createdAt,
      qualityScore: run.critique.qualityScore,
    })),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = parseReasoningRunInput(body);
    const run = await runReasoningPipeline(input);

    return NextResponse.json({
      ok: true,
      run,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json(
        {
          ok: false,
          error: error.message,
          code: "VALIDATION_ERROR",
          details: error.issues,
        },
        { status: 400 },
      );
    }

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

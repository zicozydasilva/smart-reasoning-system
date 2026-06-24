import { NextResponse } from "next/server";

import { runEvalSuite } from "@/lib/evals/runner";
import { getLatestEvalRun, listEvalRuns, saveEvalRun } from "@/lib/storage/eval-runs";

export async function GET() {
  const [runs, latest] = await Promise.all([listEvalRuns(10), getLatestEvalRun()]);

  return NextResponse.json({
    ok: true,
    runs,
    latest,
  });
}

export async function POST() {
  try {
    const run = runEvalSuite();
    await saveEvalRun(run);

    return NextResponse.json({
      ok: true,
      run,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to run evaluation suite.",
        code: "EVAL_RUN_FAILED",
      },
      { status: 500 },
    );
  }
}

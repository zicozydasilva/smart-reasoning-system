import { NextResponse } from "next/server";

import { getEvalRun } from "@/lib/storage/eval-runs";

type EvalRunRouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: EvalRunRouteParams) {
  const { id } = await params;
  const run = await getEvalRun(id);

  if (!run) {
    return NextResponse.json(
      {
        ok: false,
        error: "Evaluation run not found.",
        code: "NOT_FOUND",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ok: true,
    run,
  });
}

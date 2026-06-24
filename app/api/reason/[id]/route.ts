import { NextResponse } from "next/server";

import { getReasoningRun } from "@/lib/storage/reasoning-runs";

type ReasonRouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: ReasonRouteParams) {
  const { id } = await params;
  const run = await getReasoningRun(id);

  if (!run) {
    return NextResponse.json(
      {
        ok: false,
        error: "Reasoning run not found.",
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

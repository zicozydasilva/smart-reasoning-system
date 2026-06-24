import { NextResponse } from "next/server";

import {
  appendFindingReviewAudit,
  getScanReport,
  updateFindingStatus,
} from "@/lib/storage/scan-reports";
import {
  assertDestructiveActionApproved,
  GuardrailError,
} from "@/lib/security/guardrails";
import { parseFindingStatusUpdate } from "@/lib/security/schemas";
import { ValidationError } from "@/lib/validation/parse";

type FindingRouteParams = {
  params: Promise<{ id: string; findingId: string }>;
};

export async function PATCH(request: Request, { params }: FindingRouteParams) {
  try {
    const { id, findingId } = await params;
    const body = await request.json();
    const update = parseFindingStatusUpdate(body);

    if (update.status === "false_positive" || update.status === "fixed") {
      assertDestructiveActionApproved(
        "Finding disposition change",
        update.approved ?? body.approved === true,
      );
    }

    const updated = await updateFindingStatus(id, findingId, update.status);

    if (!updated) {
      return NextResponse.json(
        {
          ok: false,
          error: "Finding not found for this scan job.",
          code: "NOT_FOUND",
        },
        { status: 404 },
      );
    }

    await appendFindingReviewAudit(id, findingId, update.status);

    const report = await getScanReport(id);
    const finding = report?.findings.find((item) => item.id === findingId) ?? null;

    return NextResponse.json({
      ok: true,
      finding,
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

    if (error instanceof GuardrailError) {
      return NextResponse.json(
        {
          ok: false,
          error: error.message,
          code: error.code,
        },
        { status: 403 },
      );
    }

    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to update finding status.",
        code: "FINDING_UPDATE_FAILED",
      },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";

import { ensureDemoScanReportSeeded } from "@/lib/db/seed";
import { enqueueScanJob } from "@/lib/jobs/enqueue";
import { parseScanInput } from "@/lib/jobs/schemas";
import {
  createQueuedScanJob,
  getScanReport,
  getScanJobStatus,
  listScanJobs,
  saveScanReport,
} from "@/lib/storage/scan-reports";
import { GuardrailError, assertReadOnlyScanMutation, validateScanRequest } from "@/lib/security/guardrails";
import { ValidationError } from "@/lib/validation/parse";

export async function GET() {
  await ensureDemoScanReportSeeded();
  const jobs = await listScanJobs(10);

  return NextResponse.json({
    ok: true,
    jobs,
  });
}

export async function POST(request: Request) {
  try {
    await ensureDemoScanReportSeeded();
    const body = await request.json();
    const input = parseScanInput(body);
    const codeSample = typeof body.codeSample === "string" ? body.codeSample : "";

    validateScanRequest({
      repositoryName: input.repositoryName,
      codeSample,
      files: input.files,
    });

    if (!input.files?.length && codeSample.trim().length < 20) {
      return NextResponse.json(
        {
          ok: false,
          error: "Code sample must be at least 20 characters.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 },
      );
    }

    const { id } = await createQueuedScanJob(input, codeSample);
    await enqueueScanJob(id);

    const status = await getScanJobStatus(id);

    return NextResponse.json({
      ok: true,
      jobId: id,
      status,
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
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to queue scan job.",
        code: "SCAN_QUEUE_FAILED",
      },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    assertReadOnlyScanMutation(body);
    const report = await getScanReport(body.id);

    if (!report) {
      return NextResponse.json(
        {
          ok: false,
          error: "Scan job not found.",
          code: "NOT_FOUND",
        },
        { status: 404 },
      );
    }

    const updatedReport = {
      ...report,
      status: body.status ?? report.status,
      currentStage: body.currentStage ?? report.currentStage,
      processedFiles: body.processedFiles ?? report.processedFiles,
    };

    await saveScanReport(updatedReport);

    return NextResponse.json({
      ok: true,
      report: updatedReport,
    });
  } catch (error) {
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
        error: error instanceof Error ? error.message : "Failed to update scan job.",
        code: "SCAN_UPDATE_FAILED",
      },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";

import { ensureDemoScanReportSeeded } from "@/lib/db/seed";
import { getScanJobStatus, getScanReport } from "@/lib/storage/scan-reports";

type ScanStatusRouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: ScanStatusRouteParams) {
  await ensureDemoScanReportSeeded();
  const { id } = await params;
  const status = await getScanJobStatus(id);

  if (!status) {
    return NextResponse.json(
      {
        ok: false,
        error: "Scan job not found.",
        code: "NOT_FOUND",
      },
      { status: 404 },
    );
  }

  const report = status.status === "completed" ? await getScanReport(id) : null;

  return NextResponse.json({
    ok: true,
    status,
    report,
  });
}

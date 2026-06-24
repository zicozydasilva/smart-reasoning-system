import { NextResponse } from "next/server";

import { ensureDemoScanReportSeeded } from "@/lib/db/seed";
import { getScanReport } from "@/lib/storage/scan-reports";

type ScanRouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: ScanRouteParams) {
  await ensureDemoScanReportSeeded();
  const { id } = await params;
  const report = await getScanReport(id);

  if (!report) {
    return NextResponse.json(
      {
        ok: false,
        error: "Scan report not found.",
        code: "NOT_FOUND",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ok: true,
    report,
  });
}

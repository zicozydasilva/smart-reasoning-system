import { NextResponse } from "next/server";

import { ensureDemoScanReportSeeded } from "@/lib/db/seed";
import { scanReportToMarkdown } from "@/lib/security/markdown";
import { getScanReport } from "@/lib/storage/scan-reports";

type ScanExportRouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: ScanExportRouteParams) {
  await ensureDemoScanReportSeeded();
  const { id } = await params;
  const report = await getScanReport(id);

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

  const markdown = scanReportToMarkdown(report);
  const filename = `${report.repositoryName.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase()}-security-report.md`;

  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

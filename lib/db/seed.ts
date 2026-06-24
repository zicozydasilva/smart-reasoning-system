import { getScanReport, saveScanReport } from "@/lib/storage/scan-reports";
import { mockScanReport } from "@/lib/fixtures/security-report";

export async function ensureDemoScanReportSeeded(): Promise<void> {
  const existing = await getScanReport(mockScanReport.id);
  if (existing) {
    return;
  }

  await saveScanReport(mockScanReport);
}

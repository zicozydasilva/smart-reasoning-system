import Link from "next/link";
import { notFound } from "next/navigation";

import { ScanReportView } from "@/components/security/scan-report-view";
import { Button } from "@/components/ui/button";
import { ensureDemoScanReportSeeded } from "@/lib/db/seed";
import { getScanReport } from "@/lib/storage/scan-reports";

type ScanResultPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ScanResultPage({ params }: ScanResultPageProps) {
  await ensureDemoScanReportSeeded();
  const { id } = await params;
  const report = await getScanReport(id);

  if (!report) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="inline-flex items-center rounded-full border px-3 py-1 text-xs text-muted-foreground">
            Phase 10 · guardrails and auditability
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Scan Result</h1>
          <p className="text-muted-foreground">Scan job ID: {id}</p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/scan">Back to scanner</Link>
        </Button>
      </div>

      <ScanReportView report={report} />
    </div>
  );
}

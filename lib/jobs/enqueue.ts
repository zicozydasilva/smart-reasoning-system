import { env } from "@/lib/env";
import { SCAN_EVENTS } from "@/lib/jobs/events";
import { runScanPipeline } from "@/lib/jobs/scan-pipeline";
import { inngest } from "@/lib/inngest/client";

export async function enqueueScanJob(jobId: string): Promise<void> {
  if (env.SCAN_JOB_MODE === "inngest") {
    await inngest.send({
      name: SCAN_EVENTS.started,
      data: { jobId },
      id: `scan-started-${jobId}`,
    });
    return;
  }

  void runScanPipeline(jobId).catch((error) => {
    console.error(`Inline scan pipeline failed for ${jobId}`, error);
  });
}

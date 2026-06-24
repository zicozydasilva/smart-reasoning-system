import { SCAN_EVENTS } from "@/lib/jobs/events";
import { runScanPipeline } from "@/lib/jobs/scan-pipeline";
import { inngest } from "@/lib/inngest/client";

export const scanStartedFunction = inngest.createFunction(
  {
    id: "scan-started-pipeline",
    retries: 3,
    triggers: [{ event: SCAN_EVENTS.started }],
  },
  async ({ event, step }) => {
    const jobId = event.data.jobId;

    await step.run("execute-scan-pipeline", async () => {
      await runScanPipeline(jobId);
    });

    await step.sendEvent("scan-completed", {
      name: SCAN_EVENTS.completed,
      data: { jobId },
      id: `scan-completed-${jobId}`,
    });
  },
);

export const inngestFunctions = [scanStartedFunction];

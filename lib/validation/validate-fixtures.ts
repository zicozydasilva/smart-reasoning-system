import { evalCases } from "@/lib/evals/fixtures";
import { mockReasoningRunFixture } from "@/lib/fixtures/reasoning";
import { mockScanJobFixture, mockScanReport } from "@/lib/fixtures/security-report";

export function validateAllFixtures(): void {
  if (!mockReasoningRunFixture.id) {
    throw new Error("Reasoning fixture failed validation.");
  }

  if (!mockScanReport.id || !mockScanJobFixture.id) {
    throw new Error("Security fixture failed validation.");
  }

  if (evalCases.length < 5) {
    throw new Error("Evaluation fixtures failed validation.");
  }
}

validateAllFixtures();

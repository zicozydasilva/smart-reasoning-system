import { SECURITY_CATEGORIES } from "@/lib/security/categories";
import type { PipelineFinding, ProcessorResult, ScanPipelineContext } from "@/lib/jobs/types";

const CATEGORY_GUIDANCE: Partial<Record<string, string>> = {
  [SECURITY_CATEGORIES.accessControl]:
    "Add middleware or route-level guards and cover the fix with an integration test for unauthorized access.",
  [SECURITY_CATEGORIES.secrets]:
    "Rotate affected secrets and add a pre-commit hook or CI check that blocks secret patterns.",
  [SECURITY_CATEGORIES.commandExecution]:
    "Replace shell invocation with a safe library API and add negative tests for malicious input.",
  [SECURITY_CATEGORIES.sqlInjection]:
    "Refactor to parameterized queries and add tests that attempt injection payloads.",
  [SECURITY_CATEGORIES.openRedirect]:
    "Introduce an allowlist helper for redirect targets and test rejected external URLs.",
  [SECURITY_CATEGORIES.fileUpload]:
    "Add server-side validation for MIME type, extension, and max size before persisting uploads.",
  [SECURITY_CATEGORIES.dependencies]:
    "Pin versions, run npm audit in CI, and review install scripts before adding new packages.",
  [SECURITY_CATEGORIES.authentication]:
    "Document public route exceptions and add tests proving protected routes return 401/403.",
};

export function runRemediationPlanner(
  context: ScanPipelineContext,
): ProcessorResult<{ findings: PipelineFinding[] }> {
  const findings = context.confirmedFindings.map((finding) => {
    const categoryGuidance = CATEGORY_GUIDANCE[finding.category];
    const remediation = categoryGuidance
      ? `${finding.remediation} ${categoryGuidance}`
      : `${finding.remediation} Add a regression test that verifies the fix and prevents reintroduction.`;

    return {
      ...finding,
      remediation,
      processorTrace: [...finding.processorTrace, "Remediation Planner"],
    };
  });

  return {
    context: {
      ...context,
      confirmedFindings: findings,
    },
    output: { findings },
  };
}

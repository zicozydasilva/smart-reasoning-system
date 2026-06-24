import type { PipelineFinding, ProcessorResult, ScanPipelineContext } from "@/lib/jobs/types";
import { explainConfidence } from "@/lib/security/confidence";
import { redactSecrets } from "@/lib/security/redact";
import { runSecurityRules } from "@/lib/security/rules";

function buildFinding(
  context: ScanPipelineContext,
  ruleId: string,
  filePath: string,
  finding: Omit<PipelineFinding, "idempotencyKey" | "filePath" | "processorTrace">,
): PipelineFinding {
  return {
    idempotencyKey: `${context.jobId}:${ruleId}:${filePath}`,
    filePath,
    processorTrace: ["Static Risk Scanner"],
    confidenceExplanation: explainConfidence(finding.ruleId, finding.confidence),
    ...finding,
  };
}

export function runStaticRiskScanner(
  context: ScanPipelineContext,
): ProcessorResult<{ candidates: PipelineFinding[] }> {
  const ruleMatches = runSecurityRules(context.files);

  const candidates = ruleMatches.map((match) =>
    buildFinding(
      context,
      `${match.ruleId}:${match.lineNumber ?? 0}`,
      match.filePath,
      {
        title: match.title,
        description: match.description,
        category: match.category,
        severity: match.severity,
        confidence: match.confidence,
        status: match.status,
        evidence: redactSecrets(match.evidence),
        remediation: match.remediation,
        ruleId: match.ruleId,
      },
    ),
  );

  return {
    context: {
      ...context,
      candidateFindings: candidates,
    },
    output: { candidates },
  };
}
